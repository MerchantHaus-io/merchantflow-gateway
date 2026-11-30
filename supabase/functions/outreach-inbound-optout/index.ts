// outreach-inbound-optout — Resend inbound webhook (`email.received`) that puts
// CAN-SPAM opt-out replies on the suppression list with no rep action.
//
// It acts only on mail addressed (To/Cc) to a shared outreach mailbox
// (OUTREACH_OPTOUT_MAILBOXES, i.e. sales@merchanthaus.io) or to a campaign's
// from_email — the addresses our From / Reply-To / List-Unsubscribe mailto point
// at. The message must be essentially nothing but an opt-out request
// (isUnsubscribeRequest); anything else is acknowledged and ignored.
//
// Auth: verify_jwt = false (Resend cannot send a JWT); the Svix signature is
// checked with RESEND_INBOUND_WEBHOOK_SECRET. Unlike the other webhooks this one
// FAILS CLOSED: with the secret unset every request is refused, because an open
// endpoint here would let anyone suppress any address.
//
// Database errors return 500 so Resend retries the delivery.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { verifySvixSignature, rejectWebhook } from "../_shared/webhook-verify.ts";
import { isUnsubscribeRequest, optOutSender, parseAddressList } from "../_shared/outreach-suppression.ts";
import { applyOptOut, loadCampaignSenders, optOutMailboxes, resolveOptOut } from "../_shared/outreach-optout-tenants.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, svix-id, svix-timestamp, svix-signature",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

type Json = Record<string, unknown>;

/** Addresses from a payload field that may be a string, string[] or {email,name}[]. */
function addresses(value: unknown): string[] {
  const items = Array.isArray(value) ? value : value == null ? [] : [value];
  const out: string[] = [];
  for (const item of items) {
    const raw = typeof item === "string"
      ? item
      : item && typeof item === "object" && typeof (item as Json).email === "string"
        ? String((item as Json).email)
        : "";
    for (const a of parseAddressList(raw)) if (!out.includes(a)) out.push(a);
  }
  return out;
}

/** First string among the given keys of an object. */
function str(obj: Json | null | undefined, ...keys: string[]): string | null {
  for (const k of keys) {
    const v = obj?.[k];
    if (typeof v === "string" && v.trim()) return v;
    if (Array.isArray(v) && typeof v[0] === "string" && v[0].trim()) return v[0];
  }
  return null;
}

/** A header value from a headers object ({name: value}) or array ([{name, value}]). */
function headerValue(headers: unknown, name: string): string | null {
  const wanted = name.toLowerCase();
  if (Array.isArray(headers)) {
    for (const h of headers) {
      if (h && typeof h === "object" && String((h as Json).name ?? "").toLowerCase() === wanted && typeof (h as Json).value === "string") {
        return (h as Json).value as string;
      }
    }
    return null;
  }
  if (headers && typeof headers === "object") {
    for (const [k, v] of Object.entries(headers as Json)) {
      if (k.toLowerCase() === wanted) return typeof v === "string" ? v : Array.isArray(v) && typeof v[0] === "string" ? v[0] : null;
    }
  }
  return null;
}

/** Plain text from an HTML body, quoted history dropped. Best effort only. */
function htmlToText(html: string): string {
  const cut = html.search(/<blockquote\b|class=["']?gmail_quote/i);
  return (cut >= 0 ? html.slice(0, cut) : html)
    .replace(/<(style|script)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|div|li|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/[ \t]+/g, " ")
    .trim();
}

/**
 * The received message's full record. The webhook carries metadata only; the
 * body comes from Resend's receiving API. Any failure returns null and the
 * caller judges on the subject alone (logged).
 */
async function fetchReceived(emailId: string): Promise<Json | null> {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) {
    console.warn("outreach-inbound-optout: RESEND_API_KEY not set; judging on the subject only");
    return null;
  }
  try {
    const response = await fetch(`https://api.resend.com/emails/receiving/${encodeURIComponent(emailId)}`, {
      headers: { Authorization: `Bearer ${key}` },
    });
    if (!response.ok) {
      console.warn("outreach-inbound-optout: receiving API returned", response.status, "for", emailId, "; judging on the subject only");
      return null;
    }
    const body = await response.json();
    return body && typeof body === "object" ? (body as Json) : null;
  } catch (e) {
    console.warn("outreach-inbound-optout: receiving API fetch failed for", emailId, e, "; judging on the subject only");
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  // Fail closed: verifySvixSignature accepts unsigned payloads when its secret is
  // unset, which is not acceptable for an endpoint that writes suppressions.
  if (!Deno.env.get("RESEND_INBOUND_WEBHOOK_SECRET")) {
    console.error("outreach-inbound-optout: RESEND_INBOUND_WEBHOOK_SECRET is not set; refusing all deliveries");
    return json({ error: "Webhook is not configured" }, 500);
  }

  const rawBody = await req.text();
  const verified = await verifySvixSignature(req, rawBody, "RESEND_INBOUND_WEBHOOK_SECRET");
  if (!verified.ok) return rejectWebhook(verified, corsHeaders);

  let payload: Json;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  if (payload?.type !== "email.received") return json({ ok: true, ignored: "event_type" });
  const data = (payload.data && typeof payload.data === "object" ? payload.data : {}) as Json;

  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const campaignSenders = await loadCampaignSenders(admin);
    const mailboxes = optOutMailboxes(campaignSenders);
    const recipients = [...addresses(data.to), ...addresses(data.cc)];
    if (!recipients.some((r) => mailboxes.includes(r))) return json({ ok: true, ignored: "not_an_outreach_mailbox" });

    const emailId = str(data, "email_id", "id");
    const received = emailId ? await fetchReceived(emailId) : null;

    const subject = str(data, "subject") ?? str(received, "subject");
    const html = str(data, "html") ?? str(received, "html");
    const text = str(data, "text") ?? str(received, "text") ?? (html ? htmlToText(html) : null);
    if (!isUnsubscribeRequest(subject, text)) return json({ ok: true, ignored: "not_opt_out" });

    const from = str(data, "from") ?? str(received, "from") ?? headerValue(received?.headers, "from");
    const replyTo = str(data, "reply_to", "replyTo") ?? str(received, "reply_to", "replyTo") ??
      headerValue(data.headers, "reply-to") ?? headerValue(received?.headers, "reply-to");
    const sender = optOutSender(from, replyTo, mailboxes);
    if (!sender) {
      console.warn("outreach-inbound-optout: opt-out with no external sender, email", emailId);
      return json({ ok: true, ignored: "no_external_sender" });
    }

    const { tenants, contacts } = await resolveOptOut(admin, sender, recipients, campaignSenders);
    if (!tenants.length) {
      // Not a contact or lead of any organisation that mailed them from this
      // address: there is no list to put them on, and none is invented.
      console.warn("outreach-inbound-optout: opt-out from an unknown sender, email", emailId);
      return json({ ok: true, ignored: "unknown_sender" });
    }

    const counts = await applyOptOut(admin, sender, tenants, contacts, "inbound_mailbox");
    console.log("outreach-inbound-optout: recorded opt-out", { emailId, tenants: tenants.length, ...counts });
    return json({ ok: true, tenants: tenants.length, ...counts });
  } catch (e) {
    console.error("outreach-inbound-optout error:", e);
    return json({ error: "Could not record the opt-out" }, 500);
  }
});
