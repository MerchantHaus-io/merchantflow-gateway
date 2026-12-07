type SequenceRow = { e: { id: string } };

/** Hidden selections must never be included in a filtered bulk action. */
export function selectedInView<T extends SequenceRow>(rows: T[], selected: ReadonlySet<string>): T[] {
  return rows.filter(row => selected.has(row.e.id));
}

export function selectView(rows: SequenceRow[], checked: boolean): Set<string> {
  return new Set(checked ? rows.map(row => row.e.id) : []);
}

interface DeleteChain {
  eq(column: string, value: string): DeleteChain;
  in(column: string, values: string[]): DeleteChain;
  select(columns: string): PromiseLike<{ data: { id: string }[] | null; error: { message: string } | null }>;
}
export interface SequenceDeleteClient {
  from(table: 'outreach_enrollments'): { delete(): DeleteChain };
}

/** Delete only enrolments in this campaign; contact/consent records are untouched. */
export async function deleteSequenceSelections(db: SequenceDeleteClient, campaignId: string, ids: string[]): Promise<string[]> {
  if (!ids.length) return [];
  const { data, error } = await db.from('outreach_enrollments').delete()
    .eq('campaign_id', campaignId).in('id', [...new Set(ids)]).select('id');
  if (error) throw new Error(error.message);
  return (data || []).map(row => row.id);
}