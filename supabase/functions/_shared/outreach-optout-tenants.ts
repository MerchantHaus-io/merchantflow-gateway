// Organisation resolution and recording for inbound opt-outs (Deno side; the
// pure decision lives in outreach-suppression.ts so vitest can cover it).
//
// Used by outreach-inbound-optout (Resend inbound webhook) and the mailbox pass
// of outreach-optout-sweep. Both see a message addressed to a shared mailbox or
// a campaign from_email and must decide which organisation's suppression list it
// belongs on without a rep in the loop.

import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  isStrictEmail,
  normalizeOutreachEmail,
  optOutTenants,
  recordOptOut,
  OUTREACH_OPTOUT_MAILBOXES,
  type CampaignSender,
} from "./outreach-suppression.ts";

type Contact = { id: string; tenant_id: string; status: string | null };

/**
 * Case-insensitive exact-match pattern for a sender address.
 *
 * Why ilike and not eq: contacts.email is free-form CRM data with no
 * lower-case constraint (send-lead-outreach lower-cases it client-side before
 * comparing), and send-lead-outreach / outreach-execute already look up
 * outreach_contacts with an escaped ilike. A plain eq on the lower-cased
 * sender would miss a lead stored as "Jane@Example.com".
 *
 * Why it is safe: the sender must already pass isStrictEmail, which refuses
 * `*` (PostgREST's alias for `%`), `%`, whitespace, quotes and commas. `_` is
 * the only LIKE wildcard a strict address can contain, and it is escaped here.
 * Every row is then re-checked for exact equality after normalisation
 * (matchesSender), so even a pattern that over-matched could not widen the set.
 */
function senderPattern(sender: string): string {
  if (!isStrictEmail(sender) || /[*%\\]/.test(sender)) throw new Error("Refusing to look up a non-strict sender address");
  return sender.replace(/_/g, "\\_");
}

function matchesSender(row: { email?: string | null }, sender: string): boolean {
  return normalizeOutreachEmail(row.email) === sender;
}

function fail(what: string, error: { message?: string } | null): never {
  throw new Error(`${what}: ${error?.message ?? "unknown error"}`);
}

/** Every campaign's sending address (they receive List-Unsubscribe mailtos). */
export async function loadCampaignSenders(admin: SupabaseClient): Promise<CampaignSender[]> {
  const { data, error } = await admin.from("outreach_campaigns").select("tenant_id, from_email").not("from_email", "is", null);
  if (error) fail("Could not load campaign senders", error);
  return (data ?? []) as CampaignSender[];
}

/** OUTREACH_OPTOUT_MAILBOXES plus every distinct campaign from_email, normalised. */
export function optOutMailboxes(campaignSenders: readonly CampaignSender[]): string[] {
  const out = new Set<string>();
  for (const m of OUTREACH_OPTOUT_MAILBOXES) {
    const n = normalizeOutreachEmail(m);
    if (n) out.add(n);
  }
  for (const c of campaignSenders) {
    const n = normalizeOutreachEmail(c.from_email);
    if (n) out.add(n);
  }
  return [...out];
}

/**
 * Organisations the opt-out applies to, plus the sender's outreach_contacts rows
 * in those organisations. Lead organisations (a contacts row with that address
 * linked to an opportunity — the link send-lead-outreach checks before mailing
 * from sales@) and outreach-contact organisations are passed separately to
 * optOutTenants, which allows only lead organisations for sales@ mail.
 * A sender that is not a strict address resolves to nothing. Lookups use the
 * escaped ilike from senderPattern and every row is re-checked for exact
 * equality, so a lookup can never match a different address.
 */
export async function resolveOptOut(
  admin: SupabaseClient,
  sender: string,
  recipients: readonly string[],
  campaignSenders: readonly CampaignSender[],
): Promise<{ tenants: string[]; contacts: Contact[] }> {
  const normalized = normalizeOutreachEmail(sender);
  if (!normalized || !isStrictEmail(normalized)) return { tenants: [], contacts: [] };
  const pattern = senderPattern(normalized);

  const { data: outreach, error: outreachErr } = await admin
    .from("outreach_contacts")
    .select("id, tenant_id, status, email")
    .ilike("email", pattern)
    .limit(500);
  if (outreachErr) fail("Could not look up outreach contacts", outreachErr);
  const outreachContacts = ((outreach ?? []) as (Contact & { email: string | null })[])
    .filter((c) => matchesSender(c, normalized))
    .map(({ id, tenant_id, status }) => ({ id, tenant_id, status }));

  const { data: leadRows, error: leadErr } = await admin
    .from("contacts")
    .select("id, tenant_id, email")
    .ilike("email", pattern)
    .limit(200);
  if (leadErr) fail("Could not look up lead contacts", leadErr);
  const leadContacts = ((leadRows ?? []) as { id: string; tenant_id: string; email: string | null }[]).filter((c) => matchesSender(c, normalized));
  let leadTenants: string[] = [];
  if (leadContacts.length) {
    const { data: opps, error: oppErr } = await admin
      .from("opportunities")
      .select("tenant_id, contact_id")
      .in("contact_id", leadContacts.map((c) => c.id))
      .limit(500);
    if (oppErr) fail("Could not look up lead opportunities", oppErr);
    // The opportunity and its contact must sit in the same organisation.
    const contactTenant = new Map(leadContacts.map((c) => [c.id, c.tenant_id]));
    leadTenants = ((opps ?? []) as { tenant_id: string | null; contact_id: string }[])
      .filter((o) => o.tenant_id && contactTenant.get(o.contact_id) === o.tenant_id)
      .map((o) => o.tenant_id as string);
  }

  const tenants = optOutTenants({
    recipients,
    sharedMailboxes: OUTREACH_OPTOUT_MAILBOXES,
    campaignSenders,
    leadTenants,
    contactTenants: outreachContacts.map((c) => c.tenant_id),
  });
  const chosen = new Set(tenants);
  return { tenants, contacts: outreachContacts.filter((c) => chosen.has(c.tenant_id)) };
}

export type ApplyCounts = { inserted: number; exists: number; invalid: number; contactsOptedOut: number };

/**
 * Records the suppression in each organisation FIRST (so the row's reason is
 * 'unsubscribe', not the opt-out trigger's 'manual'), then moves the sender's
 * outreach contacts there to opted_out. The contact trigger
 * (outreach_contact_reply_stop) stops any active/paused enrolment, so enrolments
 * are not touched here. Bounced and converted contacts keep their status; the
 * suppression row alone stops further mail to them. Throws on database errors.
 */
export async function applyOptOut(
  admin: SupabaseClient,
  sender: string,
  tenants: readonly string[],
  contacts: readonly Contact[],
  source: string,
): Promise<ApplyCounts> {
  const counts: ApplyCounts = { inserted: 0, exists: 0, invalid: 0, contactsOptedOut: 0 };
  for (const tenant of tenants) {
    const outcome = await recordOptOut(admin, tenant, sender, source);
    counts[outcome]++;
    if (outcome === "invalid") continue;
    const ids = contacts
      .filter((c) => c.tenant_id === tenant && !["opted_out", "bounced", "converted"].includes(c.status ?? ""))
      .map((c) => c.id);
    if (!ids.length) continue;
    const { data, error } = await admin
      .from("outreach_contacts")
      .update({ status: "opted_out" })
      .eq("tenant_id", tenant)
      .in("id", ids)
      .not("status", "in", "(opted_out,bounced,converted)")
      .select("id");
    if (error) fail("Could not opt out outreach contacts", error);
    counts.contactsOptedOut += (data ?? []).length;
  }
  return counts;
}
