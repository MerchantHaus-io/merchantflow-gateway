import { describe, expect, it } from 'vitest';
import { canDisqualify, disqualifyFromSequence, type DisqualifyClient } from './outreachDisqualify';

type Call = { table: string; values: Record<string, unknown>; filters: [string, unknown][] };

function fakeDb(options: { enrollmentRows?: number; enrollmentError?: string; contactRows?: number; contactError?: string } = {}) {
  const calls: Call[] = [];
  const db: DisqualifyClient = {
    from(table) {
      return {
        update(values) {
          const call: Call = { table, values, filters: [] };
          calls.push(call);
          const chain = {
            eq(column: string, value: string) { call.filters.push([column, value]); return chain; },
            in(column: string, values: string[]) { call.filters.push([column, values]); return chain; },
            async select() {
              if (table === 'outreach_enrollments') {
                return options.enrollmentError
                  ? { data: null, error: { message: options.enrollmentError } }
                  : { data: Array.from({ length: options.enrollmentRows ?? 1 }, (_, i) => ({ id: `enrollment-${i}` })), error: null };
              }
              return options.contactError
                ? { data: null, error: { message: options.contactError } }
                : { data: Array.from({ length: options.contactRows ?? 1 }, (_, i) => ({ id: `contact-${i}` })), error: null };
            },
          };
          return chain;
        },
      };
    },
  };
  return { db, calls };
}

describe('disqualifyFromSequence', () => {
  it('cancels only an active or paused enrollment, then marks the contact disqualified', async () => {
    const { db, calls } = fakeDb();
    await disqualifyFromSequence(db, 'enrollment-1', 'contact-1');

    expect(calls).toEqual([
      { table: 'outreach_enrollments', values: { status: 'cancelled' }, filters: [['id', 'enrollment-1'], ['status', ['active', 'paused']]] },
      { table: 'outreach_contacts', values: { status: 'disqualified' }, filters: [['id', 'contact-1']] },
    ]);
    expect(calls.some(call => call.table === 'outreach_suppressions')).toBe(false);
  });

  it('does not change the contact when the enrollment is already stopped', async () => {
    const { db, calls } = fakeDb({ enrollmentRows: 0 });
    await expect(disqualifyFromSequence(db, 'enrollment-1', 'contact-1')).rejects.toThrow('Only an active or paused sequence');
    expect(calls).toHaveLength(1);
  });

  it('reports that the sequence stopped if the contact update fails', async () => {
    const { db } = fakeDb({ contactError: 'permission denied' });
    await expect(disqualifyFromSequence(db, 'enrollment-1', 'contact-1')).rejects.toThrow('The sequence stopped, but the contact could not be marked disqualified: permission denied');
  });
});

describe('canDisqualify', () => {
  it('allows active and paused cadences only', () => {
    expect(canDisqualify('active')).toBe(true);
    expect(canDisqualify('paused')).toBe(true);
    expect(canDisqualify('cancelled')).toBe(false);
    expect(canDisqualify('completed')).toBe(false);
    expect(canDisqualify('replied')).toBe(false);
  });
});
