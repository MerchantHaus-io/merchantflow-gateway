import { describe, it, expect } from 'vitest';
import { isManualMessageId, manualMessageId, planKey, planMailboxSync, sentMailSearch, type SentMessage, type SyncTouch } from '../../supabase/functions/_shared/outreach-sync';
import { LEAD_INTAKE_INTRO_FLAG } from '../../supabase/functions/_shared/outreach-policy';

// The 12-step template: email touches are 2, 5 (thread of 2), 8, 11 (thread of 8), 12.
const CHANNELS = ['linkedin', 'email', 'call', 'linkedin', 'email', 'call', 'linkedin', 'email', 'call', 'linkedin', 'email', 'email'];
const cadence = (over: Partial<Record<number, Partial<SyncTouch>>> = {}): SyncTouch[] =>
  CHANNELS.map((channel, i) => ({ id: `t${i + 1}`, touch_number: i + 1, channel, status: 'pending', provider_message_id: null, notes: null, title: `Step ${i + 1}`, ...over[i + 1] }));
const msg = (id: string, day: number, subject = `Subject ${id}`): SentMessage => ({ id, threadId: `th-${id}`, sentAt: Date.UTC(2026, 10, day), subject });

describe('planMailboxSync', () => {
  it('maps the first sent email to email 1 and a follow-up to email 2, oldest first', () => {
    const plan = planMailboxSync(cadence({ 1: { status: 'completed' } }), [msg('b', 5), msg('a', 2)]);
    expect(plan.matches.map(m => [m.touchNumber, m.messageId])).toEqual([[2, 'a'], [5, 'b']]);
    // Steps 3 and 4 sit before email 2 and are still pending: they must be skipped for the DB order rule.
    expect(plan.skips.map(s => s.touchNumber)).toEqual([3, 4]);
    expect(plan.unmatched).toBe(0);
    expect(plan.issue).toBeNull();
  });

  it('skips every pending earlier step, including touch 1, before the last match', () => {
    const plan = planMailboxSync(cadence(), [msg('a', 2)]);
    expect(plan.matches.map(m => m.touchNumber)).toEqual([2]);
    expect(plan.skips.map(s => s.touchNumber)).toEqual([1]);
  });

  it('ignores messages already recorded on a touch and continues from the next pending email', () => {
    const touches = cadence({ 1: { status: 'completed' }, 2: { status: 'completed', provider_message_id: 'a' }, 3: { status: 'completed' }, 4: { status: 'completed' } });
    const plan = planMailboxSync(touches, [msg('a', 2), msg('b', 6)]);
    expect(plan.matches.map(m => [m.touchNumber, m.messageId])).toEqual([[5, 'b']]);
    expect(plan.skips).toEqual([]);
  });

  it('never targets a Lead Intake flagged touch; it is skipped instead', () => {
    const plan = planMailboxSync(cadence({ 1: { status: 'completed' }, 2: { notes: `${LEAD_INTAKE_INTRO_FLAG} intro` } }), [msg('a', 2)]);
    expect(plan.matches.map(m => m.touchNumber)).toEqual([5]);
    expect(plan.skips.map(s => s.touchNumber)).toEqual([2, 3, 4]);
  });

  it('counts sent emails beyond the remaining email touches as unmatched', () => {
    const sent = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id, i) => msg(id, i + 1));
    const plan = planMailboxSync(cadence(), sent);
    expect(plan.matches.map(m => m.touchNumber)).toEqual([2, 5, 8, 11, 12]);
    expect(plan.unmatched).toBe(2);
  });

  it('refuses while a send claim is unconfirmed', () => {
    const plan = planMailboxSync(cadence({ 2: { provider_message_id: 'sending:t2' } }), [msg('a', 2)]);
    expect(plan.issue).toMatch(/unconfirmed/);
    expect(plan.matches).toEqual([]);
  });

  it('plans nothing when no new mail is found', () => {
    expect(planMailboxSync(cadence(), [])).toEqual({ matches: [], skips: [], unmatched: 0, issue: null });
  });

  it('planKey changes when the matches change, so apply only writes what was previewed', () => {
    const a = planKey(planMailboxSync(cadence(), [msg('a', 2)]));
    const b = planKey(planMailboxSync(cadence(), [msg('a', 2), msg('b', 3)]));
    expect(a).not.toEqual(b);
    expect(a).toBe(planKey(planMailboxSync(cadence(), [msg('a', 2)])));
  });
});

describe('sentMailSearch', () => {
  it('searches the Sent folder for the contact since enrolment', () => {
    expect(sentMailSearch(' Ann@Example.com ', '2026-11-01T00:00:00Z')).toBe(`in:sent to:ann@example.com after:${Date.parse('2026-11-01T00:00:00Z') / 1000}`);
  });
  it('rejects unusable input rather than searching all mail', () => {
    expect(sentMailSearch('not an email', '2026-11-01T00:00:00Z')).toBeNull();
    expect(sentMailSearch('a@b.co', null)).toBeNull();
    expect(sentMailSearch('a@b.co OR from:x@y.z', '2026-11-01T00:00:00Z')).toBeNull();
  });
});

describe('manual message ids', () => {
  it('round-trips and never matches a real Gmail id or a send claim', () => {
    expect(isManualMessageId(manualMessageId('t2'))).toBe(true);
    expect(isManualMessageId('18c2f0a9b1')).toBe(false);
    expect(isManualMessageId('sending:t2')).toBe(false);
    expect(isManualMessageId(null)).toBe(false);
  });
});
