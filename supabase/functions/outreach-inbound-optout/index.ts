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
 * The received message's full record from Resend's receiving API (the webhook
 * carries metadata only). Returns null on any failure — no key, non-2xx, a
 * network error or a non-object body — and the caller then refuses the
 * delivery with 500 so Resend retries. Logs carry the email id only.
 */
async function fetchReceived(emailId: string): Promise<Json | null> {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) {
    console.error("outreach-inbound-optout: RESEND_API_KEY not set; cannot read the body of email", emailId);
    return null;
  }
  try {
    const response = await fetch(`https://api.resend.com/emails/receiving/${encodeURIComponent(emailId)}`, {
      headers: { Authorization: `Bearer ${key}` },
    });
    if (!response.ok) {
      console.error("outreach-inbound-optout: receiving API returned", response.status, "for email", emailId);
      return null;
    }
    const body = await response.json();
    if (!body || typeof body !== "object") {
      console.error("outreach-inbound-optout: receiving API returned no record for email", emailId);
      return null;
    }
    return body as Json;
  } catch (e) {
    console.error("outreach-inbound-optout: receiving API fetch failed for email", emailId, e instanceof Error ? e.message : String(e));
    return null;
  }
}

/**
 * True when the object carries a body field: `text` or `html` present as a
 * string or an explicit null (an empty message). A record with neither key is
 * an unknown shape, not an empty body, and is not judged.
 */
function hasBody(obj: Json | null | undefined): boolean {
  if (!obj) return false;
  const present = (k: string) => k in obj && (typeof obj[k] === "string" || obj[k] === null);
  return present("text") || present("html");
}

/**
 * Stricter test for the webhook payload itself: only a non-empty `text` or
 * `html` string counts. A payload with `"text": null` may mean "not included"
 * rather than "empty", so it falls through to the receiving-API fetch instead
 * of being judged as an empty body on its subject alone.
 */
function hasPayloadBody(obj: Json | null | undefined): boolean {
  if (!obj) return false;
  const filled = (k: string) => typeof obj[k] === "string" && obj[k].trim() !== "";
  return filled("text") || filled("html");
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

    // Never judge on the subject alone: our List-Unsubscribe mailto pre-fills the
    // subject "unsubscribe", and the body can say the opposite. The body comes
    // from the payload if Resend included a non-empty one, otherwise from the receiving API;
    // if neither is available the delivery is refused (500) so Resend retries.
    // A body that was fetched and is genuinely empty is judged as empty.
    const emailId = str(data, "email_id", "id");
    let received: Json | null = null;
    let source: Json | null = hasPayloadBody(data) ? data : null;
    if (!source) {
      if (!emailId) {
        console.error("outreach-inbound-optout: email.received without a body or an email id");
        return json({ error: "Message body unavailable" }, 500);
      }
      received = await fetchReceived(emailId);
      if (!received || !hasBody(received)) {
        if (received) console.error("outreach-inbound-optout: receiving API record has no text or html for email", emailId);
        return json({ error: "Message body unavailable; retry" }, 500);
      }
      source = received;
    }

    const subject = str(data, "subject") ?? str(received, "subject");
    const html = typeof source.html === "string" ? source.html : "";
    const text = typeof source.text === "string" && source.text.trim() ? source.text : html ? htmlToText(html) : "";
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
