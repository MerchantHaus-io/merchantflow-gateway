/**
 * Pure helpers for the outreach Opt Out action and the suppression list page.
 *
 * The database does the real work: setting `outreach_contacts.status` to
 * 'opted_out' fires `outreach_contact_suppress_opt_out` (drizzle 0006), which
 * records the address in `outreach_suppressions`, and `outreach_contact_reply_stop`
 * (0001), which stops any active or paused enrolment. These helpers only decide
 * what the UI offers and how it reads the rows back.
 */

/**
 * Contact statuses that can be opted out. Every status except 'opted_out'
 * itself: an address that has been emailed ('sent', 'cadence_active',
 * 'replied'), bounced or even converted can still ask not to be contacted, and
 * the suppression is recorded against the address, not the contact row.
 */
export function canOptOutContact(status: string | null | undefined): boolean {
  return typeof status === 'string' && status !== '' && status !== 'opted_out';
}

export const SUPPRESSION_REASONS = ['unsubscribe', 'complaint', 'manual', 'not_interested'] as const;
export type SuppressionReason = typeof SUPPRESSION_REASONS[number];

const REASON_LABELS: Record<SuppressionReason, string> = {
  unsubscribe: 'Unsubscribed',
  complaint: 'Spam complaint',
  manual: 'Opted out by staff',
  not_interested: 'Not interested',
};

/** Human label for a stored reason; an unknown value is shown as stored. */
export function suppressionReasonLabel(reason: string): string {
  return (REASON_LABELS as Record<string, string>)[reason] ?? reason;
}

const SOURCE_LABELS: Record<string, string> = {
  outreach_contact: 'Contact opt-out',
  backfill_0006: 'Backfill',
  manual: 'Manual',
};

/** Human label for a stored source; edge-function sources fall through as stored. */
export function suppressionSourceLabel(source: string): string {
  return SOURCE_LABELS[source] ?? source.replace(/_/g, ' ');
}

export type SuppressionRow = { id: string; email: string; reason: string; source: string; created_at: string };

/**
 * Filter by reason ('all' for every reason) and a case-insensitive substring of
 * the email, then order newest first. Rows with an unparseable timestamp sort last.
 */
export function filterSuppressions<T extends SuppressionRow>(rows: readonly T[], query: string, reason: string): T[] {
  const q = query.trim().toLowerCase();
  const time = (r: T) => { const t = Date.parse(r.created_at); return Number.isNaN(t) ? -Infinity : t; };
  return rows
    .filter(r => (reason === 'all' || r.reason === reason) && (!q || r.email.toLowerCase().includes(q)))
    .sort((a, b) => time(b) - time(a));
}

/**
 * Supabase reports an RLS-filtered UPDATE or DELETE as success with no rows,
 * so a write is only confirmed when `.select()` returned the affected row.
 * Returns an error message for the caller to throw, or null when it landed.
 */
export function unconfirmedWriteMessage(rows: readonly unknown[] | null | undefined, action: 'opt-out' | 'removal'): string | null {
  if (rows && rows.length > 0) return null;
  return action === 'removal'
    ? 'Nothing was removed. Only admins can remove a suppression, and it may already be gone.'
    : 'The contact was not opted out. You may not have access to it, or it was changed by someone else.';
}
