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
interface ReadChain {
  eq(column: string, value: string): ReadChain;
  in(column: string, values: string[]): PromiseLike<{ data: { id: string; contact_id: string }[] | null; error: { message: string } | null }>;
}
export interface SequenceDeleteClient {
  from(table: 'outreach_enrollments'): { select(columns: string): ReadChain };
  from(table: 'outreach_contacts'): { delete(): DeleteChain };
}

/**
 * Delete the selected enrolments' contacts from this campaign, so the same CSV can be uploaded again.
 * Enrolments and step history go with them; opt-outs live on the suppression list and are kept.
 * Returns the removed enrolment ids.
 */
export async function deleteSequenceSelections(db: SequenceDeleteClient, campaignId: string, ids: string[]): Promise<string[]> {
  if (!ids.length) return [];
  const { data: rows, error: readError } = await db.from('outreach_enrollments').select('id,contact_id')
    .eq('campaign_id', campaignId).in('id', [...new Set(ids)]);
  if (readError) throw new Error(readError.message);
  const contactIds = [...new Set((rows || []).map(r => r.contact_id))];
  if (!contactIds.length) return [];
  const { data, error } = await db.from('outreach_contacts').delete()
    .eq('campaign_id', campaignId).in('id', contactIds).select('id');
  if (error) throw new Error(error.message);
  const gone = new Set((data || []).map(row => row.id));
  return (rows || []).filter(r => gone.has(r.contact_id)).map(r => r.id);
}
