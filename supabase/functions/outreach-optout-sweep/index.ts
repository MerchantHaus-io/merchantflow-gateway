// outreach-optout-sweep — scheduled, read-only Gmail sweep that puts CAN-SPAM
// opt-out replies on the suppression list with no rep action.
//
// Two passes, each isolated per token / enrolment so one bad mailbox does not
// stop the rest:
//
//  a. Mailbox pass. Every connected Gmail (google_calendar_tokens with a gmail
//     scope) is searched for recent mail delivered to a shared outreach mailbox
//     (sales@merchanthaus.io) or a campaign from_email — e.g. a rep who is a
//     member of the sales@ Google Group. Opt-outs are attributed through
//     resolveOptOut: only organisations where the sender is a known contact.
//
//  b. Cadence pass. Gmail cadences that have stopped (completed / cancelled /
//     replied / paused) no longer get reply checks, because outreach-execute only
//     looks for replies when a rep acts. For those enrolments the assigned rep's
//     mailbox is searched for mail from the contact since enrolment, and an
//     opt-out among it suppresses the address in the enrolment's organisation.
//
// Mail is never modified (no labels, no read state). Callers: CRON_SECRET /
// pg_cron token or the service-role key only; a signed-in user gets 403.
//
// Body (optional): { "days": 3, "lookback_days": 30 } — mailbox window in days
// (1..14) and how far back stopped enrolments are swept (1..60).

import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { requireInvoker } from "../_shared/require-invoker.ts";
import { contactMailSearch } from "../_shared/outreach-policy.ts";
import {
  isAddressSuppressed,
  isUnsubscribeRequest,
  optOutSender,
  parseAddressList,
  recordOptOut,
} from "../_shared/outreach-suppression.ts";
import { applyOptOut, loadCampaignSenders, optOutMailboxes, resolveOptOut } from "../_shared/outreach-optout-tenants.ts";
import {
  GMAIL_TOKEN_COLUMNS,
  gmailReader,
  hasGmailScope,
  header,
  metadataPath,
  type GmailGet,
  type GmailList,
  type GmailMessage,
  type GmailTokenRow,
} from "../_shared/gmail-token.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const MAILBOX_HEADERS = ["From", "Reply-To", "Subject", "To", "Cc", "Delivered-To", "Message-ID", "Date"];
const CADENCE_HEADERS = ["From", "Subject"];
const MAILBOX_MAX_MESSAGES = 50;
const CADENCE_MAX_MESSAGES = 10;
const CADENCE_MAX_ENROLLMENTS = 200;
// Stopped cadences that no longer get rep-driven reply checks. 'not_interested'
// is excluded (the contact is already opted out and suppressed); 'active' is
// left to outreach-execute's check on rep action.
const SWEPT_ENROLLMENT_STATUSES = ["completed", "cancelled", "replied", "paused"];

function clampInt(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(n)));
}

function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

async function mailboxPass(admin: SupabaseClient, days: number) {
  const counts = { tokens: 0, messages: 0, optOuts: 0, unresolved: 0, inserted: 0, exists: 0, contactsOptedOut: 0, errors: 0 };
  const campaignSenders = await loadCampaignSenders(admin);
  const mailboxes = optOutMailboxes(campaignSenders);
  if (!mailboxes.length) return counts;
  // Mailbox addresses are normalised addresses; quoting them keeps a stray
  // character from changing the query's structure.
  const terms = mailboxes.flatMap((m) => [`deliveredto:"${m}"`, `to:"${m}"`, `cc:"${m}"`]).join(" OR ");
  const query = `(${terms}) newer_than:${days}d -in:sent -in:chats`;

  const { data: tokens, error } = await admin.from("google_calendar_tokens").select(GMAIL_TOKEN_COLUMNS).ilike("scopes", "%gmail%");
  if (error) throw new Error(`Could not load Gmail tokens: ${error.message}`);

  // The same message reaches every member of a Google Group; judge it once
  // (keyed by Message-ID, see below).
  const seen = new Set<string>();
  for (const token of (tokens ?? []) as GmailTokenRow[]) {
    if (!hasGmailScope(token)) continue;
    counts.tokens++;
    try {
      const get = await gmailReader(admin, token);
      const list = await get<GmailList>(`messages?q=${encodeURIComponent(query)}&maxResults=${MAILBOX_MAX_MESSAGES}`);
      for (const item of list.messages ?? []) {
        try {
          const message = await get<GmailMessage>(metadataPath(item.id, MAILBOX_HEADERS));
          counts.messages++;
          if (!isUnsubscribeRequest(header(message, "Subject"), message.snippet ?? null)) continue;
          const sender = optOutSender(header(message, "From"), header(message, "Reply-To"), mailboxes);
          if (!sender) continue;
          const recipients = [
            ...parseAddressList(header(message, "To")),
            ...parseAddressList(header(message, "Cc")),
            ...parseAddressList(header(message, "Delivered-To")),
          ];
          // Every member of a Google Group holds a copy of the same message, and
          // their Delivered-To differs, so it is not part of the key. Message-ID
          // identifies the message itself; without one, sender + subject + Date.
          const messageId = (header(message, "Message-ID") ?? "").trim();
          const key = messageId
            ? `id:${messageId}`
            : `h:${sender}|${header(message, "Subject") ?? ""}|${header(message, "Date") ?? ""}`;
          if (seen.has(key)) continue;
          seen.add(key);
          counts.optOuts++;
          const { tenants, contacts } = await resolveOptOut(admin, sender, recipients, campaignSenders);
          if (!tenants.length) {
            counts.unresolved++;
            console.warn("outreach-optout-sweep: opt-out from an unknown sender, message", item.id);
            continue;
          }
          const applied = await applyOptOut(admin, sender, tenants, contacts, "inbound_mailbox");
          counts.inserted += applied.inserted;
          counts.exists += applied.exists;
          counts.contactsOptedOut += applied.contactsOptedOut;
        } catch (e) {
          counts.errors++;
          console.error("outreach-optout-sweep: mailbox message", item.id, "failed:", errorMessage(e));
        }
      }
    } catch (e) {
      counts.errors++;
      console.error("outreach-optout-sweep: mailbox token", token.id, "failed:", errorMessage(e));
    }
  }
  return counts;
}

type Enrollment = { id: string; tenant_id: string; contact_id: string; assigned_user_id: string | null; assigned_email: string | null; created_at: string | null };
type Contact = { id: string; tenant_id: string; email: string | null; status: string | null };

async function cadencePass(admin: SupabaseClient, lookbackDays: number) {
  const counts = { enrollments: 0, searched: 0, alreadySuppressed: 0, noToken: 0, optOuts: 0, inserted: 0, exists: 0, contactsOptedOut: 0, errors: 0 };
  const since = new Date(Date.now() - lookbackDays * 86_400_000).toISOString();
  const { data: enrollments, error } = await admin
    .from("outreach_enrollments")
    .select("id, tenant_id, contact_id, assigned_user_id, assigned_email, created_at")
    .in("status", SWEPT_ENROLLMENT_STATUSES)
    .gte("updated_at", since)
    .order("updated_at", { ascending: false })
    .limit(CADENCE_MAX_ENROLLMENTS);
  if (error) throw new Error(`Could not load enrolments: ${error.message}`);
  const rows = (enrollments ?? []) as Enrollment[];
  if (!rows.length) return counts;

  const { data: contactRows, error: contactErr } = await admin
    .from("outreach_contacts")
    .select("id, tenant_id, email, status")
    .in("id", [...new Set(rows.map((r) => r.contact_id))]);
  if (contactErr) throw new Error(`Could not load enrolled contacts: ${contactErr.message}`);
  const contacts = new Map(((contactRows ?? []) as Contact[]).map((c) => [c.id, c]));

  // One token lookup / refresh per assignee per run. null = no usable token.
  const readers = new Map<string, GmailGet | null>();
  const readerFor = async (e: Enrollment): Promise<GmailGet | null> => {
    const key = `${e.tenant_id}|${e.assigned_user_id}|${e.assigned_email ?? ""}`;
    if (readers.has(key)) return readers.get(key) ?? null;
    let reader: GmailGet | null = null;
    if (e.assigned_user_id) {
      // Same lookup as outreach-execute: the assignee's own token in this tenant.
      let q = admin.from("google_calendar_tokens").select(GMAIL_TOKEN_COLUMNS).eq("tenant_id", e.tenant_id).eq("user_id", e.assigned_user_id);
      if (e.assigned_email) q = q.eq("user_email", e.assigned_email);
      const { data: token, error: tokenErr } = await q.maybeSingle();
      if (tokenErr) throw new Error(`Could not load Gmail token: ${tokenErr.message}`);
      if (token && hasGmailScope(token as GmailTokenRow)) {
        try {
          reader = await gmailReader(admin, token as GmailTokenRow);
        } catch (e) {
          // Cache the failure so a dead refresh token is tried once per run, not
          // once per enrolment; the remaining enrolments count as noToken.
          readers.set(key, null);
          throw e;
        }
      }
    }
    readers.set(key, reader);
    return reader;
  };

  for (const enrollment of rows) {
    counts.enrollments++;
    try {
      const contact = contacts.get(enrollment.contact_id);
      if (!contact || contact.tenant_id !== enrollment.tenant_id || !contact.email) continue;
      if (contact.status === "opted_out" || (await isAddressSuppressed(admin, enrollment.tenant_id, contact.email))) {
        counts.alreadySuppressed++;
        continue;
      }
      const query = contactMailSearch(contact.email, enrollment.created_at);
      if (!query) continue;
      const get = await readerFor(enrollment);
      if (!get) {
        counts.noToken++;
        continue;
      }
      counts.searched++;
      const list = await get<GmailList>(`messages?q=${encodeURIComponent(query)}&maxResults=${CADENCE_MAX_MESSAGES}`);
      let optedOut = false;
      for (const item of list.messages ?? []) {
        const message = await get<GmailMessage>(metadataPath(item.id, CADENCE_HEADERS));
        if (isUnsubscribeRequest(header(message, "Subject"), message.snippet ?? null)) {
          optedOut = true;
          break;
        }
      }
      if (!optedOut) continue;
      counts.optOuts++;
      // Suppression first, so its reason is 'unsubscribe' rather than the
      // contact trigger's 'manual'.
      const outcome = await recordOptOut(admin, enrollment.tenant_id, contact.email, "reply_sweep");
      if (outcome === "inserted") counts.inserted++;
      if (outcome === "exists") counts.exists++;
      if (outcome === "invalid") continue;
      if (!["opted_out", "bounced", "converted"].includes(contact.status ?? "")) {
        const { data: updated, error: updateErr } = await admin
          .from("outreach_contacts")
          .update({ status: "opted_out" })
          .eq("id", contact.id)
          .eq("tenant_id", enrollment.tenant_id)
          .not("status", "in", "(opted_out,bounced,converted)")
          .select("id");
        if (updateErr) throw new Error(`Could not opt out contact: ${updateErr.message}`);
        counts.contactsOptedOut += (updated ?? []).length;
        contact.status = "opted_out";
      }
    } catch (e) {
      counts.errors++;
      console.error("outreach-optout-sweep: enrolment", enrollment.id, "failed:", errorMessage(e));
    }
  }
  return counts;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const auth = await requireInvoker(req, corsHeaders);
  if ("response" in auth) return auth.response;
  if (auth.invoker.kind === "user") return json({ error: "This job runs on a schedule only" }, 403);

  const body = await req.json().catch(() => ({}));
  const days = clampInt(body?.days, 3, 1, 14);
  const lookbackDays = clampInt(body?.lookback_days, 30, 1, 60);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const result: Record<string, unknown> = { ok: true, days, lookback_days: lookbackDays };
  try {
    result.mailbox = await mailboxPass(admin, days);
  } catch (e) {
    result.ok = false;
    result.mailbox = { error: errorMessage(e) };
    console.error("outreach-optout-sweep: mailbox pass failed:", errorMessage(e));
  }
  try {
    result.cadence = await cadencePass(admin, lookbackDays);
  } catch (e) {
    result.ok = false;
    result.cadence = { error: errorMessage(e) };
    console.error("outreach-optout-sweep: cadence pass failed:", errorMessage(e));
  }
  return json(result, result.ok ? 200 : 500);
});
