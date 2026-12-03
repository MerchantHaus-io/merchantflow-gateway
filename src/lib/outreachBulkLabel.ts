// Bulk labels for contacts in a sequence. Each label maps to the same writes
// the single-contact actions make, so database stop/suppression triggers apply.
import { disqualifyFromSequence, type DisqualifyClient } from './outreachDisqualify';

export type SequenceLabel = 'done' | 'not_interested' | 'opted_out' | 'disqualified' | 'paused' | 'active';

export const SEQUENCE_LABELS: { value: SequenceLabel; label: string; hint: string }[] = [
  { value: 'done', label: 'Mark done', hint: 'Finishes the sequence; remaining steps are cancelled.' },
  { value: 'not_interested', label: 'Not interested', hint: 'Stops the sequence; the address is not suppressed.' },
  { value: 'opted_out', label: 'Opted out', hint: 'Stops the sequence and adds the address to the suppression list.' },
  { value: 'disqualified', label: 'Disqualified', hint: 'Stops the sequence; the address is not suppressed.' },
  { value: 'paused', label: 'Pause', hint: 'Holds remaining steps until resumed.' },
  { value: 'active', label: 'Resume', hint: 'Restarts a paused sequence.' },
];

/** Which enrolment statuses a label may be applied from. */
export function labelApplies(label: SequenceLabel, status: string): boolean {
  if (label === 'paused') return status === 'active';
  if (label === 'active') return status === 'paused';
  return status === 'active' || status === 'paused';
}

export async function applySequenceLabel(db: DisqualifyClient, label: SequenceLabel, enrollmentId: string, contactId: string): Promise<void> {
  if (label === 'disqualified') return disqualifyFromSequence(db, enrollmentId, contactId);
  if (label === 'opted_out') {
    const r = await db.from('outreach_contacts').update({ status: 'opted_out' }).eq('id', contactId).select('id');
    if (r.error) throw new Error(r.error.message);
    if (!r.data?.length) throw new Error('This contact could not be opted out.');
    return;
  }
  const status = label === 'done' ? 'completed' : label;
  const from = label === 'paused' ? ['active'] : label === 'active' ? ['paused'] : ['active', 'paused'];
  const r = await db.from('outreach_enrollments').update({ status }).eq('id', enrollmentId).in('status', from).select('id');
  if (r.error) throw new Error(r.error.message);
  if (!r.data?.length) throw new Error('This sequence is no longer in a state that label applies to.');
}
