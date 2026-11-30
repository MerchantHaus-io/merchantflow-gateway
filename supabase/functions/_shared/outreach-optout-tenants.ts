// Organisation resolution and recording for inbound opt-outs (Deno side; the
// pure decision lives in outreach-suppression.ts so vitest can cover it).
//
// Used by outreach-inbound-optout (Resend inbound webhook) and the mailbox pass
// of outreach-optout-sweep. Both see a message addressed to a shared mailbox or
// a campaign from_email and must decide which organisation's suppression list it
// belongs on without a rep in the loop.

import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  normalizeOutreachEmail,
  optOutTenants,
  recordOptOut,
  OUTREACH_OPTOUT_MAILBOXES,
  type CampaignSender,
} from "./outreach-suppression.ts";

type Contact = { id: string; tenant_id: string; status: string | null };

/** ilike pattern matching exactly this string (escapes \ % _). */
function exactIlike(value: string): string {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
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
 * in those organisations. "Knows the sender" means an outreach_contacts row with
 * that address, or a contacts row with that address linked to an opportunity (the
 * same contact -> opportunity link send-lead-outreach checks before mailing).
 * Emails are compared case-insensitively with an escaped, exact ilike.
 */
export async function resolveOptOut(
  admin: SupabaseClient,
  sender: string,
  recipients: readonly string[],
  campaignSenders: readonly CampaignSender[],
): Promise<{ tenants: string[]; contacts: Contact[] }> {
  const pattern = exactIlike(sender);

  const { data: outreach, error: outreachErr } = await admin
    .from("outreach_contacts")
    .select("id, tenant_id, status")
    .ilike("email", pattern)
    .limit(500);
  if (outreachErr) fail("Could not look up outreach contacts", outreachErr);
  const outreachContacts = (outreach ?? []) as Contact[];

  const { data: leadContacts, error: leadErr } = await admin
    .from("contacts")
    .select("id, tenant_id")
    .ilike("email", pattern)
    .limit(200);
  if (leadErr) fail("Could not look up lead contacts", leadErr);
  const leadIds = (leadContacts ?? []).map((c: { id: string }) => c.id);
  let leadTenants: string[] = [];
  if (leadIds.length) {
    const { data: opps, error: oppErr } = await admin
      .from("opportunities")
      .select("tenant_id, contact_id")
      .in("contact_id", leadIds)
      .limit(500);
    if (oppErr) fail("Could not look up lead opportunities", oppErr);
    // The opportunity and its contact must sit in the same organisation.
    const contactTenant = new Map((leadContacts ?? []).map((c: { id: string; tenant_id: string }) => [c.id, c.tenant_id]));
    leadTenants = (opps ?? [])
      .filter((o: { tenant_id: string | null; contact_id: string }) => o.tenant_id && contactTenant.get(o.contact_id) === o.tenant_id)
      .map((o: { tenant_id: string }) => o.tenant_id);
  }

  const tenants = optOutTenants({
    recipients,
    sharedMailboxes: OUTREACH_OPTOUT_MAILBOXES,
    campaignSenders,
    knownTenants: [...outreachContacts.map((c) => c.tenant_id), ...leadTenants],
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
