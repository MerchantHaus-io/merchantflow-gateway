import { describe, expect, it } from 'vitest';
import { deleteSequenceSelections, selectedInView, selectView, type SequenceDeleteClient } from './outreachSelection';

describe('filtered sequence selections', () => {
  const due = [{ e: { id: 'due-1' } }, { e: { id: 'due-2' } }];
  it('select-all selects exactly the contacts matching the current filter', () => {
    expect([...selectView(due, true)]).toEqual(['due-1', 'due-2']);
  });
  it('excludes previously selected contacts hidden by a new filter', () => {
    expect(selectedInView(due, new Set(['due-1', 'upcoming-1']))).toEqual([due[0]]);
  });
  it('unchecking select-all clears the selection', () => {
    expect(selectView(due, false).size).toBe(0);
  });
  it('deletes the selected contacts in this campaign so a re-upload is not a duplicate', async () => {
    const calls: unknown[] = [];
    const read = {
      eq(column: string, value: string) { calls.push(['eq', column, value]); return read; },
      in(column: string, values: string[]) { calls.push(['in', column, values]); return Promise.resolve({ data: [{ id: 'due-1', contact_id: 'c-1' }], error: null }); },
    };
    const del = {
      eq(column: string, value: string) { calls.push(['eq', column, value]); return del; },
      in(column: string, values: string[]) { calls.push(['in', column, values]); return del; },
      select(columns: string) { calls.push(['select', columns]); return Promise.resolve({ data: [{ id: 'c-1' }], error: null }); },
    };
    const db = { from(table: string) { calls.push(['from', table]); return table === 'outreach_enrollments' ? { select: () => read } : { delete() { calls.push(['delete']); return del; } }; } } as unknown as SequenceDeleteClient;
    expect(await deleteSequenceSelections(db, 'campaign-1', ['due-1', 'due-1'])).toEqual(['due-1']);
    expect(calls).toEqual([['from', 'outreach_enrollments'], ['eq', 'campaign_id', 'campaign-1'], ['in', 'id', ['due-1']], ['from', 'outreach_contacts'], ['delete'], ['eq', 'campaign_id', 'campaign-1'], ['in', 'id', ['c-1']], ['select', 'id']]);
  });
  it('does not issue a delete for an empty filtered selection', async () => {
    const db: SequenceDeleteClient = { from() { throw new Error('Unexpected delete'); } };
    expect(await deleteSequenceSelections(db, 'campaign-1', [])).toEqual([]);
  });
  it('reports denied deletes instead of claiming success', async () => {
    const read = { eq() { return read; }, in() { return Promise.resolve({ data: [{ id: 'due-1', contact_id: 'c-1' }], error: null }); } };
    const chain = { eq() { return chain; }, in() { return chain; }, select() { return Promise.resolve({ data: null, error: { message: 'Access denied' } }); } };
    const db = { from(t: string) { return t === 'outreach_enrollments' ? { select: () => read } : { delete() { return chain; } }; } } as unknown as SequenceDeleteClient;
    await expect(deleteSequenceSelections(db, 'campaign-1', ['due-1'])).rejects.toThrow('Access denied');
  });
});