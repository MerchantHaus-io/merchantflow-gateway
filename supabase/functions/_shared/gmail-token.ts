// Read-only Gmail access from a stored google_calendar_tokens row, for
// server-side jobs (outreach-optout-sweep). Refreshes an expired access token
// with the stored refresh token and writes the new one back, scoped by the row's
// id and tenant_id — the same refresh google-gmail-sync and outreach-execute do
// inline.

import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

export const GMAIL_TOKEN_COLUMNS = "id,tenant_id,user_id,user_email,access_token,refresh_token,expires_at,scopes";

export type GmailTokenRow = {
  id: string;
  tenant_id: string;
  user_id: string | null;
  user_email: string | null;
  access_token: string;
  refresh_token: string | null;
  expires_at: string | null;
  scopes: string | null;
};

export type GmailHeader = { name: string; value: string };
export type GmailMessage = { id: string; threadId?: string; snippet?: string; payload?: { headers?: GmailHeader[] } };
export type GmailList = { messages?: { id: string; threadId?: string }[] };
export type GmailGet = <T>(path: string) => Promise<T>;

const GMAIL_BASE = "https://www.googleapis.com/gmail/v1/users/me/";

export function hasGmailScope(token: Pick<GmailTokenRow, "scopes">): boolean {
  return (token.scopes ?? "").includes("gmail");
}

export function header(message: GmailMessage, name: string): string | null {
  const wanted = name.toLowerCase();
  return message.payload?.headers?.find((h) => h.name.toLowerCase() === wanted)?.value ?? null;
}

async function accessTokenFor(admin: SupabaseClient, token: GmailTokenRow): Promise<string> {
  const expires = token.expires_at ? new Date(token.expires_at).getTime() : 0;
  // Refresh a minute early so a token does not expire mid-run.
  if (token.access_token && expires > Date.now() + 60_000) return token.access_token;
  if (!token.refresh_token) throw new Error(`Gmail token ${token.id} is expired and has no refresh token`);
  const clientId = Deno.env.get("GOOGLE_OAUTH_CLIENT_ID");
  const clientSecret = Deno.env.get("GOOGLE_OAUTH_CLIENT_SECRET");
  if (!clientId || !clientSecret) throw new Error("Google OAuth client is not configured");
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: token.refresh_token,
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });
  if (!response.ok) throw new Error(`Gmail token ${token.id} refresh failed: ${response.status}`);
  const refreshed = await response.json();
  if (typeof refreshed?.access_token !== "string") throw new Error(`Gmail token ${token.id} refresh returned no access token`);
  const expiresIn = Number(refreshed.expires_in) || 3600;
  const { error } = await admin
    .from("google_calendar_tokens")
    .update({ access_token: refreshed.access_token, expires_at: new Date(Date.now() + expiresIn * 1000).toISOString() })
    .eq("id", token.id)
    .eq("tenant_id", token.tenant_id);
  if (error) throw new Error(`Gmail token ${token.id} could not be saved: ${error.message}`);
  token.access_token = refreshed.access_token;
  token.expires_at = new Date(Date.now() + expiresIn * 1000).toISOString();
  return refreshed.access_token;
}

/**
 * Returns a GET-only caller for paths under users/me/ (e.g. `messages?q=...`).
 * There is deliberately no way to send a body or method: the sweep only reads.
 */
export async function gmailReader(admin: SupabaseClient, token: GmailTokenRow): Promise<GmailGet> {
  const accessToken = await accessTokenFor(admin, token);
  return async <T>(path: string): Promise<T> => {
    const response = await fetch(`${GMAIL_BASE}${path}`, { headers: { Authorization: `Bearer ${accessToken}` } });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(`Gmail request failed (${response.status}): ${result?.error?.message ?? "unknown error"}`);
    return result as T;
  };
}

/** Metadata-only fetch of one message with the headers the opt-out checks read. */
export function metadataPath(id: string, headers: readonly string[]): string {
  const params = headers.map((h) => `metadataHeaders=${encodeURIComponent(h)}`).join("&");
  return `messages/${encodeURIComponent(id)}?format=metadata&${params}`;
}
