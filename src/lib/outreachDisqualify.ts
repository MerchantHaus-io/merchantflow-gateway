// Disqualification stops this managed sequence without opting the address out
// or adding it to the organisation-wide suppression list.

type Result<T> = { data: T | null; error: { message: string } | null };

type UpdateChain = {
  eq(column: string, value: string): UpdateChain;
  in(column: string, values: string[]): UpdateChain;
  select(columns?: string): PromiseLike<Result<{ id: string }[]>>;
};

/** Minimal client slice so the sequence-stop guarantees can be tested. */
export interface DisqualifyClient {
  from(table: string): { update(values: Record<string, unknown>): UpdateChain };
}

export function canDisqualify(status: string): boolean {
  return status === 'active' || status === 'paused';
}

export async function disqualifyFromSequence(
  db: DisqualifyClient,
  enrollmentId: string,
  contactId: string,
): Promise<void> {
  // Stop the cadence first. outreach_stop_enrollment() cancels every pending
  // touch; the status predicate prevents an already-finished cadence changing.
  const stopped = await db.from('outreach_enrollments')
    .update({ status: 'cancelled' })
    .eq('id', enrollmentId)
    .in('status', ['active', 'paused'])
    .select('id');
  if (stopped.error) throw new Error(stopped.error.message);
  if (!stopped.data?.length) throw new Error('Only an active or paused sequence can be disqualified.');

  // This is a contact outcome, not an opt-out. No suppression row is written.
  const marked = await db.from('outreach_contacts')
    .update({ status: 'disqualified' })
    .eq('id', contactId)
    .select('id');
  if (marked.error) {
    throw new Error(`The sequence stopped, but the contact could not be marked disqualified: ${marked.error.message}`);
  }
  if (!marked.data?.length) {
    throw new Error('The sequence stopped, but the contact could not be marked disqualified.');
  }
}
