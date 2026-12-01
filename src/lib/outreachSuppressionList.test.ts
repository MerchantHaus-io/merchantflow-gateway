import { describe, it, expect } from 'vitest';
import { buildSuppressedSet, chunkSuppressionLookups, filterSuppressions, isAlreadySuppressedError, isSuppressed, normalizeSuppressionEmail } from './outreachSuppressionList';

describe('normalizeSuppressionEmail', () => {
  it('trims and lower-cases a valid address', () => {
    expect(normalizeSuppressionEmail('  Jane.Doe@Example.COM ')).toBe('jane.doe@example.com');
  });
  it('rejects empty, non-string, @-less, leading-@ and domain-less values', () => {
    for (const v of ['', '   ', 'nobody', '@example.com', 'jane@', ' jane@  ', null, undefined, 42, {}]) {
      expect(normalizeSuppressionEmail(v)).toBeNull();
    }
  });
});

describe('buildSuppressedSet / isSuppressed', () => {
  const set = buildSuppressedSet([{ email: 'A@Example.com' }, { email: 'b@example.com ' }, { email: 'broken' }]);
  it('normalises stored rows and drops unusable ones', () => {
    expect([...set].sort()).toEqual(['a@example.com', 'b@example.com']);
  });
  it('matches regardless of case and whitespace', () => {
    expect(isSuppressed(set, ' a@EXAMPLE.com')).toBe(true);
    expect(isSuppressed(set, 'c@example.com')).toBe(false);
    expect(isSuppressed(set, '')).toBe(false);
    expect(isSuppressed(set, undefined)).toBe(false);
  });
  it('handles a missing list', () => {
    expect(buildSuppressedSet(undefined).size).toBe(0);
  });
});

describe('filterSuppressions', () => {
  const rows = [
    { id: '1', email: 'jane@acme.com', reason: 'unsubscribe', source: 'reply' },
    { id: '2', email: 'bob@shop.io', reason: 'manual', source: 'manual' },
    { id: '3', email: 'ann@acme.com', reason: 'complaint', source: null },
  ];
  it('returns every row for an empty query', () => {
    expect(filterSuppressions(rows, '  ')).toHaveLength(3);
  });
  it('matches email, reason and source case-insensitively', () => {
    expect(filterSuppressions(rows, 'ACME').map(r => r.id)).toEqual(['1', '3']);
    expect(filterSuppressions(rows, 'Complaint').map(r => r.id)).toEqual(['3']);
    expect(filterSuppressions(rows, 'reply').map(r => r.id)).toEqual(['1']);
  });
  it('returns nothing when nothing matches', () => {
    expect(filterSuppressions(rows, 'zzz')).toEqual([]);
  });
});

describe('isAlreadySuppressedError', () => {
  it('recognises a unique violation', () => {
    expect(isAlreadySuppressedError({ code: '23505', message: 'duplicate key' })).toBe(true);
  });
  it('rejects other errors and non-objects', () => {
    for (const v of [{ code: '42501' }, new Error('x'), null, undefined, '23505']) expect(isAlreadySuppressedError(v)).toBe(false);
  });
});

describe('chunkSuppressionLookups', () => {
  it('normalises, de-duplicates, drops invalid values and sorts', () => {
    expect(chunkSuppressionLookups([' B@x.com', 'a@x.com', 'b@X.COM', 'broken', null, ''])).toEqual([['a@x.com', 'b@x.com']]);
  });
  it('splits into chunks of the given size', () => {
    const emails = Array.from({ length: 450 }, (_, i) => `u${String(i).padStart(3, '0')}@x.com`);
    const chunks = chunkSuppressionLookups(emails, 200);
    expect(chunks.map(c => c.length)).toEqual([200, 200, 50]);
    expect(chunks.flat()).toHaveLength(450);
  });
  it('returns no chunks for an empty list and rejects a bad size', () => {
    expect(chunkSuppressionLookups([])).toEqual([]);
    expect(() => chunkSuppressionLookups(['a@x.com'], 0)).toThrow();
  });
});
