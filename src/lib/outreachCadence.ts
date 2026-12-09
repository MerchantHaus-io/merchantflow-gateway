import { parse } from 'csv-parse/browser/esm/sync';
import { z } from 'zod';
import { fromZonedTime } from 'date-fns-tz';
export { emailIssue } from '../../supabase/functions/_shared/outreach-policy';
import { IMPORT_FIELDS, IMPORT_KEYS, normalizeImport, importTimezone } from '../../supabase/functions/_shared/outreach-import';
export { IMPORT_FIELDS, normalizeImport } from '../../supabase/functions/_shared/outreach-import';

export const CSV_FIELDS = IMPORT_KEYS;
export type CsvField = typeof CSV_FIELDS[number];
export type CsvContact = Record<CsvField, string> & { source_system: string };
export function readCsv(text: string): { headers: string[]; rows: string[][] } {
  const records: string[][] = parse(text, { bom: true, skip_empty_lines: true, trim: true, max_record_size: 20000 });
  if (records.length < 2) throw new Error('Include a header and at least one contact');
  if (records.length > 501) throw new Error('Import up to 500 contacts at a time');
  const [headers, ...rows] = records;
  if (headers.some(h => !h) || new Set(headers).size !== headers.length) throw new Error('Column headings must be unique and nonempty');
  return { headers, rows };
}
export function guessMapping(headers: string[]): Record<CsvField, string> {
  const key = (h: string) => h.toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  return Object.fromEntries(CSV_FIELDS.map(f => [f, IMPORT_FIELDS[f].slice(1).map(alias => headers.find(h => key(h) === alias)).find(Boolean) || ''])) as Record<CsvField, string>;
}
/** Contact statuses that keep a contact out of a new cadence (matches the manual "Add contact" picker). */
export const NOT_ENROLABLE = ['replied', 'opted_out', 'bounced', 'converted', 'disqualified'] as const;
/**
 * A contact already stored for this sequence. `enrolled` is false when the contact row has no
 * enrollment — it is then absent from the cadence list, which is built from enrollments.
 */
export type ExistingContact = { email: string; status?: string | null; enrolled: boolean };
export type DuplicateKind = 'in_file' | 'enrolled' | 'hidden' | 'flagged';
/**
 * Statuses a rep set that the import may override on request. Disqualified is a rep's call, and the
 * enrolment trigger resets the contact to cadence_active. Replied, bounced, converted and opted-out
 * are refused by outreach_validate_enrollment, so they are never offered.
 */
export const REENROLABLE = ['disqualified'] as const;
export type PreviewOptions = { reenrolFlagged?: boolean };
export function previewCsv(headers: string[], rows: string[][], map: Record<CsvField, string>, existing: (string | ExistingContact)[], options: PreviewOptions = {}) {
  const known = new Map<string, ExistingContact>();
  for (const e of existing) {
    const entry = typeof e === 'string' ? { email: e, enrolled: true } : e;
    const key = entry.email.trim().toLowerCase();
    const prior = known.get(key);
    // An enrolled copy wins: if any row for this address has a cadence, it is visible in the list.
    if (!prior || (!prior.enrolled && entry.enrolled)) known.set(key, entry);
  }
  const firstRow = new Map<string, number>();
  const accepted: CsvContact[] = [];
  const issues: string[] = [];
  const warnings: string[] = [];
  const duplicates: Record<DuplicateKind, number> = { in_file: 0, enrolled: 0, hidden: 0, flagged: 0 };
  /** Emails accepted only because the reviewer chose to re-enrol flagged leads. */
  const reenrol: string[] = [];
  const tami = headers.includes('TAMI Contact Id') || headers.includes('Contact Email Address');
  rows.forEach((row, i) => {
    const raw = Object.fromEntries(CSV_FIELDS.map(f => [f, row[headers.indexOf(map[f])] || '']));
    if (!raw.website && map.website === 'Website') raw.website = row[headers.indexOf('Simple Url')] || '';
    let contact: CsvContact;
    try { contact = { ...normalizeImport(raw).row, source_system: tami ? 'TAMI' : '' }; }
    catch (e) { issues.push(`Row ${i + 2}: ${e instanceof Error ? e.message : 'invalid contact'}`); return; }
    contact.email = contact.email.trim().toLowerCase();
    if (!z.string().email().safeParse(contact.email).success) { issues.push(`Row ${i + 2}: invalid email`); return; }
    const earlier = firstRow.get(contact.email);
    if (earlier !== undefined) { duplicates.in_file++; issues.push(`Row ${i + 2}: ${contact.email} is repeated in this file (first on row ${earlier})`); return; }
    const stored = known.get(contact.email);
    if (stored?.enrolled) { duplicates.enrolled++; issues.push(`Row ${i + 2}: ${contact.email} is already enrolled in this sequence`); return; }
    const flagged = !!stored && REENROLABLE.includes((stored.status || '') as typeof REENROLABLE[number]);
    if (flagged) duplicates.flagged++;
    if (flagged && options.reenrolFlagged) reenrol.push(contact.email);
    else if (flagged) {
      issues.push(`Row ${i + 2}: ${contact.email} is already in this sequence as ${(stored.status || '').replace(/_/g, ' ')} with no active cadence, so it is not shown in the list — choose “Re-enrol flagged leads” to start a new cadence`);
      return;
    } else if (stored && NOT_ENROLABLE.includes((stored.status || '') as typeof NOT_ENROLABLE[number])) {
      // Stored for this sequence but with no cadence, so it is not in the list — say so, or it reads as a phantom duplicate.
      duplicates.hidden++;
      issues.push(`Row ${i + 2}: ${contact.email} is already in this sequence as ${(stored.status || '').replace(/_/g, ' ')}, which cannot be enrolled again; it has no cadence, so it is not shown in the list`);
      return;
    }
    // A stored contact with no cadence and an enrolable status falls through: the server reuses that row and enrols it.
    const zone = importTimezone(contact.timezone);
    if (zone === null) { warnings.push(`Row ${i + 2}: timezone “${contact.timezone}” not recognised; use the reviewed default`); contact.timezone = ''; }
    else contact.timezone = zone;
    firstRow.set(contact.email, i + 2); accepted.push(contact);
  });
  return { accepted, issues, warnings, duplicates, reenrol };
}
/** One line explaining why rows were skipped as duplicates, or '' when none were. */
export function duplicateSummary(d: Record<DuplicateKind, number>, reenrolling = 0): string {
  const flaggedSkipped = d.flagged - reenrolling;
  const parts = [
    d.enrolled && `${d.enrolled} already enrolled in this sequence`,
    flaggedSkipped > 0 && `${flaggedSkipped} flagged as disqualified with no active cadence (not shown in the list)`,
    d.hidden && `${d.hidden} already in this sequence as replied, opted out, bounced or converted, which cannot be enrolled`,
    d.in_file && `${d.in_file} repeated within this file`,
  ].filter(Boolean);
  return parts.length ? `Skipped as duplicates: ${parts.join('; ')}.` : '';
}
export function nextTouch<T extends { touch_number: number; status: string }>(touches: T[]) {
  return [...touches].sort((a, b) => a.touch_number - b.touch_number).find(t => t.status === 'pending');
}
export function ctDate(iso: string) {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso)) + ' CT';
}
export function ctInputToUtc(value: string) { return fromZonedTime(value, 'America/Chicago').toISOString(); }