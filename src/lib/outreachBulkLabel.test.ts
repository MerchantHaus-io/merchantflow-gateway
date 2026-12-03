import { describe, expect, it } from 'vitest';
import { applySequenceLabel, labelApplies } from './outreachBulkLabel';

function fakeDb() {
  const calls: { table: string; values: Record<string, unknown>; filters: unknown[][] }[] = [];
  return { calls, db: { from(table: string) { return { update(values: Record<string, unknown>) {
    const call = { table, values, filters: [] as unknown[][] }; calls.push(call);
    const chain = { eq: (c: string, v: string) => { call.filters.push(['eq', c, v]); return chain; }, in: (c: string, v: string[]) => { call.filters.push(['in', c, v]); return chain; }, select: () => Promise.resolve({ data: [{ id: 'x' }], error: null }) };
    return chain; } }; } } };
}

describe('sequence labels', () => {
  it('mark done completes only an active or paused enrolment', async () => {
    const { db, calls } = fakeDb();
    await applySequenceLabel(db, 'done', 'e1', 'c1');
    expect(calls).toEqual([{ table: 'outreach_enrollments', values: { status: 'completed' }, filters: [['eq', 'id', 'e1'], ['in', 'status', ['active', 'paused']]] }]);
  });
  it('opted out marks the contact so the suppression trigger runs', async () => {
    const { db, calls } = fakeDb();
    await applySequenceLabel(db, 'opted_out', 'e1', 'c1');
    expect(calls[0]).toMatchObject({ table: 'outreach_contacts', values: { status: 'opted_out' } });
  });
  it('pause and resume apply only from the opposite state', () => {
    expect(labelApplies('paused', 'active')).toBe(true);
    expect(labelApplies('paused', 'paused')).toBe(false);
    expect(labelApplies('active', 'paused')).toBe(true);
    expect(labelApplies('done', 'completed')).toBe(false);
  });
});
