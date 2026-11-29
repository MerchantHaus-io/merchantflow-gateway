import { describe, it, expect } from 'vitest';
import { canOptOutContact, filterSuppressions, suppressionReasonLabel, suppressionSourceLabel, unconfirmedWriteMessage, SUPPRESSION_REASONS } from './outreachOptOut';

describe('canOptOutContact', () => {
  it.each(['pending', 'sent', 'cadence_active', 'replied', 'bounced', 'converted'])('offers opt-out for %s', status => {
    expect(canOptOutContact(status)).toBe(true);
  });
  it('does not offer it for an already opted-out contact or a missing status', () => {
    for (const s of ['opted_out', '', null, undefined]) expect(canOptOutContact(s)).toBe(false);
  });
});

describe('labels', () => {
  it('labels every reason the CHECK constraint allows', () => {
    for (const r of SUPPRESSION_REASONS) expect(suppressionReasonLabel(r)).not.toBe(r);
  });
  it('falls back to the stored value for unknown reasons and sources', () => {
    expect(suppressionReasonLabel('bogus')).toBe('bogus');
    expect(suppressionSourceLabel('resend_webhook')).toBe('resend webhook');
    expect(suppressionSourceLabel('outreach_contact')).toBe('Contact opt-out');
  });
});

describe('filterSuppressions', () => {
  const rows = [
    { id: '1', email: 'a@x.com', reason: 'manual', source: 'manual', created_at: '2026-11-01T00:00:00Z' },
    { id: '2', email: 'b@y.com', reason: 'complaint', source: 'resend_webhook', created_at: '2026-11-20T00:00:00Z' },
    { id: '3', email: 'c@x.com', reason: 'unsubscribe', source: 'outreach-execute', created_at: 'not a date' },
    { id: '4', email: 'D@X.com', reason: 'manual', source: 'outreach_contact', created_at: '2026-11-10T00:00:00Z' },
  ];
  it('orders newest first, unparseable timestamps last', () => {
    expect(filterSuppressions(rows, '', 'all').map(r => r.id)).toEqual(['2', '4', '1', '3']);
  });
  it('filters by reason', () => {
    expect(filterSuppressions(rows, '', 'manual').map(r => r.id)).toEqual(['4', '1']);
  });
  it('filters by a trimmed, case-insensitive email substring', () => {
    expect(filterSuppressions(rows, '  @X.COM ', 'all').map(r => r.id)).toEqual(['4', '1', '3']);
    expect(filterSuppressions(rows, 'x.com', 'unsubscribe').map(r => r.id)).toEqual(['3']);
  });
  it('does not mutate the input', () => {
    const copy = [...rows];
    filterSuppressions(rows, '', 'all');
    expect(rows).toEqual(copy);
  });
});

describe('unconfirmedWriteMessage', () => {
  it('is null when a row came back', () => {
    expect(unconfirmedWriteMessage([{ id: '1' }], 'removal')).toBeNull();
    expect(unconfirmedWriteMessage([{ id: '1' }], 'opt-out')).toBeNull();
  });
  it('reports an RLS-filtered no-op write as a failure', () => {
    for (const rows of [[], null, undefined]) {
      expect(unconfirmedWriteMessage(rows, 'removal')).toMatch(/Only admins/);
      expect(unconfirmedWriteMessage(rows, 'opt-out')).toMatch(/not opted out/);
    }
  });
});
