/**
 * Client-side helpers for the outreach suppression list (`outreach_suppressions`).
 *
 * The database is the authority: a CHECK constraint and a trigger normalise the
 * stored address, and the edge functions check suppression before sending. These
 * helpers only keep the UI honest — hide suppressed addresses from the enrol
 * picker, validate the "Add address" form, and tell a duplicate insert apart from
 * a real failure.
 */

export type SuppressionRow = {
  id?: string;
  email: string;
  reason?: string | null;
  source?: string | null;
  created_at?: string | null;
};

/**
 * Trim and lower-case an address. Returns null unless it has an '@' after at
 * least one character and a non-empty domain part (mirrors the DB CHECK, which
 * requires '@' at position > 1).
 */
export function normalizeSuppressionEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  const at = email.indexOf('@');
  if (at <= 0) return null;
  if (!email.slice(at + 1).length) return null;
  return email;
}

/** Set of normalised suppressed addresses. Rows with unusable emails are ignored. */
export function buildSuppressedSet(rows: ReadonlyArray<Pick<SuppressionRow, 'email'>> | null | undefined): Set<string> {
  const set = new Set<string>();
  for (const row of rows ?? []) {
    const email = normalizeSuppressionEmail(row?.email);
    if (email) set.add(email);
  }
  return set;
}

/** Whether an address (in any case / with stray whitespace) is on the list. */
export function isSuppressed(set: ReadonlySet<string>, email: unknown): boolean {
  const normalized = normalizeSuppressionEmail(email);
  return !!normalized && set.has(normalized);
}

/** Case-insensitive search over email, reason and source. Empty query returns every row. */
export function filterSuppressions<T extends SuppressionRow>(rows: ReadonlyArray<T>, query: string): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...rows];
  return rows.filter(r => [r.email, r.reason, r.source].some(v => typeof v === 'string' && v.toLowerCase().includes(q)));
}

/** True for a Postgres unique violation — the address is already suppressed. */
export function isAlreadySuppressedError(err: unknown): boolean {
  return !!err && typeof err === 'object' && (err as { code?: unknown }).code === '23505';
}

/**
 * Unique, normalised, sorted addresses split into chunks for `.in('email', chunk)`
 * lookups. Sorting keeps the result stable so it can be part of a query key;
 * chunking keeps each request's URL short and well under PostgREST's max-rows.
 */
export function chunkSuppressionLookups(emails: ReadonlyArray<unknown>, size = 200): string[][] {
  if (!Number.isInteger(size) || size < 1) throw new Error('chunk size must be a positive integer');
  const unique = [...new Set(emails.map(normalizeSuppressionEmail).filter((e): e is string => !!e))].sort();
  const chunks: string[][] = [];
  for (let i = 0; i < unique.length; i += size) chunks.push(unique.slice(i, i + size));
  return chunks;
}
