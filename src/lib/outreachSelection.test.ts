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
  it('deletes only selected enrolments in the current campaign, not contact records', async () => {
    const calls: unknown[] = [];
    const chain = {
      eq(column: string, value: string) { calls.push(['eq', column, value]); return chain; },
      in(column: string, values: string[]) { calls.push(['in', column, values]); return chain; },
      select(columns: string) { calls.push(['select', columns]); return Promise.resolve({ data: [{ id: 'due-1' }], error: null }); },
    };
    const db: SequenceDeleteClient = { from(table) { calls.push(['from', table]); return { delete() { calls.push(['delete']); return chain; } }; } };
    expect(await deleteSequenceSelections(db, 'campaign-1', ['due-1', 'due-1'])).toEqual(['due-1']);
    expect(calls).toEqual([['from', 'outreach_enrollments'], ['delete'], ['eq', 'campaign_id', 'campaign-1'], ['in', 'id', ['due-1']], ['select', 'id']]);
  });
  it('does not issue a delete for an empty filtered selection', async () => {
    const db: SequenceDeleteClient = { from() { throw new Error('Unexpected delete'); } };
    expect(await deleteSequenceSelections(db, 'campaign-1', [])).toEqual([]);
  });
  it('reports denied deletes instead of claiming success', async () => {
    const chain = { eq() { return chain; }, in() { return chain; }, select() { return Promise.resolve({ data: null, error: { message: 'Access denied' } }); } };
    const db: SequenceDeleteClient = { from() { return { delete() { return chain; } }; } };
    await expect(deleteSequenceSelections(db, 'campaign-1', ['due-1'])).rejects.toThrow('Access denied');
  });
});