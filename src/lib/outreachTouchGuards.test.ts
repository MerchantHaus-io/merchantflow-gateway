import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LEAD_INTAKE_INTRO_NOTE, manualOutcomeIssue } from '../../supabase/functions/_shared/outreach-policy';
import {
  CALL_OUTCOME_OPTIONS, LINKEDIN_OUTCOME_OPTIONS, MANUAL_OUTCOMES, capeDate, capeDates, defaultOutcomeId, findOutcomeOption,
  formatSendWindow, inSendWindow, NOTES_MAX, outcomeNotesPrefixLength, isWeekday, nextSendWindow, outcomeIssue, outcomeNotes, replyReadsAsOptOut, threadParentIssue,
  CONNECTION_REQUEST_OPTION, isLeadIntakeFlagged, outcomeOptions, windowBlocksSend,
  type ThreadTouchFields,
} from './outreachTouchGuards';

const weekdays = (d: string) => isWeekday(d);
// 2026-11-23 is a Monday. SAST = UTC+2, no DST.
describe('nextSendWindow / inSendWindow', () => {
  it('Friday 20:30 SAST rolls to Monday 16:00 SAST', () => {
    const next = nextSendWindow(new Date('2026-11-27T18:30:00Z'), weekdays);
    expect(next?.toISOString()).toBe('2026-11-30T14:00:00.000Z');
    expect(formatSendWindow(next!)).toBe('Mon 30 Nov, 16:00–20:00 SAST');
  });
  it('a holiday Monday rolls to Tuesday', () => {
    const next = nextSendWindow(new Date('2026-11-27T18:30:00Z'), d => isWeekday(d) && d !== '2026-11-30');
    expect(next?.toISOString()).toBe('2026-12-01T14:00:00.000Z');
    expect(formatSendWindow(next!)).toBe('Tue 1 Dec, 16:00–20:00 SAST');
  });
  it('Saturday 10:00 SAST rolls to Monday', () => {
    expect(nextSendWindow(new Date('2026-11-28T08:00:00Z'), weekdays)?.toISOString()).toBe('2026-11-30T14:00:00.000Z');
  });
  it('before 16:00 on a working day opens today at 16:00', () => {
    expect(nextSendWindow(new Date('2026-11-25T09:00:00Z'), weekdays)?.toISOString()).toBe('2026-11-25T14:00:00.000Z');
  });
  it('before 16:00 on a holiday opens the next working day', () => {
    expect(nextSendWindow(new Date('2026-11-25T09:00:00Z'), d => isWeekday(d) && d !== '2026-11-25')?.toISOString()).toBe('2026-11-26T14:00:00.000Z');
  });
  it('inside the window returns now', () => {
    const now = new Date('2026-11-25T15:00:00Z');
    expect(nextSendWindow(now, weekdays)).toBe(now);
    expect(inSendWindow(now, true)).toBe(true);
  });
  it('a holiday blocks the window even at 17:00', () => {
    expect(inSendWindow(new Date('2026-11-25T15:00:00Z'), false)).toBe(false);
  });
  it('20:00 SAST closes the window', () => {
    expect(inSendWindow(new Date('2026-11-25T18:00:00Z'), true)).toBe(false);
    expect(nextSendWindow(new Date('2026-11-25T18:00:00Z'), weekdays)?.toISOString()).toBe('2026-11-26T14:00:00.000Z');
  });
  it('uses the Cape Town date after UTC midnight differs', () => {
    // 23 Nov 22:30Z is already Tue 24 Nov 00:30 SAST.
    expect(capeDate(new Date('2026-11-23T22:30:00Z'))).toBe('2026-11-24');
    expect(nextSendWindow(new Date('2026-11-23T22:30:00Z'), weekdays)?.toISOString()).toBe('2026-11-24T14:00:00.000Z');
  });
  it('lists consecutive Cape Town dates across a month end', () => {
    expect(capeDates(new Date('2026-11-29T10:00:00Z'), 4)).toEqual(['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02']);
  });
  it('returns null when no working day is in reach', () => {
    expect(nextSendWindow(new Date('2026-11-28T08:00:00Z'), () => false, 5)).toBeNull();
  });
});

describe('threadParentIssue', () => {
  const touch5: ThreadTouchFields = { touch_number: 5, status: 'pending', thread_touch: 2 };
  const parent = (over: Partial<ThreadTouchFields>): ThreadTouchFields => ({ touch_number: 2, status: 'completed', provider_message_id: 'm1', provider_thread_id: 't1', ...over });
  it('is null for un-threaded touches and a sent parent', () => {
    expect(threadParentIssue({ touch_number: 1, status: 'pending', thread_touch: null }, [])).toBeNull();
    expect(threadParentIssue(touch5, [parent({}), touch5])).toBeNull();
  });
  it('allows a parent marked done by hand: the server sends a new email instead of a reply', () => {
    expect(threadParentIssue(touch5, [parent({ provider_message_id: 'manual:t2', provider_thread_id: null })])).toBeNull();
  });
  it('still blocks a completed parent with no message on record', () => {
    expect(threadParentIssue(touch5, [parent({ provider_message_id: null, provider_thread_id: null })])).toMatch(/no confirmed Gmail message/);
  });
  it('flags a skipped parent and points to Skip', () => {
    const issue = threadParentIssue(touch5, [parent({ status: 'skipped', provider_message_id: null, provider_thread_id: null })]);
    expect(issue).toBe('Touch 2 was skipped, so there is no thread to reply in. Add a reason and Skip this touch below.');
  });
  it('tells the rep to resume first when the enrolment is paused (Skip is hidden then)', () => {
    const issue = threadParentIssue(touch5, [parent({ status: 'skipped' })], 'paused');
    expect(issue).toBe('Touch 2 was skipped, so there is no thread to reply in. Resume the cadence, then add a reason and Skip this touch.');
    expect(threadParentIssue(touch5, [parent({ status: 'skipped' })], 'active')).toContain('Skip this touch below');
  });
  it('exempts a Lead Intake flagged touch: the server skips it before checking the thread', () => {
    const flagged = { ...touch5, notes: LEAD_INTAKE_INTRO_NOTE };
    expect(threadParentIssue(flagged, [parent({ status: 'skipped' })])).toBeNull();
    expect(threadParentIssue(flagged, [])).toBeNull();
    expect(threadParentIssue({ ...touch5, notes: 'rep note [lead-intake-intro]' }, [parent({ status: 'skipped' })])).toContain('was skipped');
  });
  it('flags a missing parent', () => { expect(threadParentIssue(touch5, [])).toContain('Touch 2 is missing'); });
  it('flags a completed parent without message or thread id', () => {
    expect(threadParentIssue(touch5, [parent({ provider_message_id: null })])).toContain('no confirmed Gmail message');
    expect(threadParentIssue(touch5, [parent({ provider_thread_id: null })])).toContain('no confirmed Gmail message');
  });
  it('treats a sending: claim as no message id', () => {
    expect(threadParentIssue(touch5, [parent({ provider_message_id: 'sending:abc' })])).toContain('no confirmed Gmail message');
    expect(threadParentIssue(touch5, [parent({ status: 'pending', provider_message_id: 'sending:abc', provider_thread_id: null })])).toContain('unconfirmed');
  });
  it('flags an unsent parent', () => {
    expect(threadParentIssue(touch5, [parent({ status: 'pending', provider_message_id: null, provider_thread_id: null })])).toContain('has not been sent');
  });
});

describe('Lead Intake flagged touches and the send window', () => {
  it('recognises the flag only at the start of the notes', () => {
    expect(isLeadIntakeFlagged({ notes: LEAD_INTAKE_INTRO_NOTE })).toBe(true);
    expect(isLeadIntakeFlagged({ notes: 'x ' + LEAD_INTAKE_INTRO_NOTE })).toBe(false);
    expect(isLeadIntakeFlagged({ notes: null })).toBe(false);
    expect(isLeadIntakeFlagged(undefined)).toBe(false);
  });
  it('the closed window blocks ordinary touches but not flagged ones', () => {
    expect(windowBlocksSend({ notes: null }, false)).toBe(true);
    expect(windowBlocksSend({ notes: LEAD_INTAKE_INTRO_NOTE }, false)).toBe(false);
    expect(windowBlocksSend({ notes: null }, true)).toBe(false);
  });
});

describe('replyReadsAsOptOut', () => {
  it('matches an explicit remove-me reply', () => { expect(replyReadsAsOptOut('please remove me from your list')).toBe(true); });
  it('ignores interest, questions and blanks', () => {
    expect(replyReadsAsOptOut('Interested, call me next week')).toBe(false);
    expect(replyReadsAsOptOut('How do I unsubscribe?')).toBe(false);
    expect(replyReadsAsOptOut('')).toBe(false);
    expect(replyReadsAsOptOut(null)).toBe(false);
  });
});

describe('manual outcome options', () => {
  it('MANUAL_OUTCOMES matches the outreach-execute complete enum', () => {
    const src = readFileSync(resolve(__dirname, '../../supabase/functions/outreach-execute/index.ts'), 'utf8');
    const m = src.match(/action: z\.literal\('complete'\)[^\n]*?outcome: z\.enum\(\[([^\]]+)\]\)/);
    expect(m).not.toBeNull();
    const serverEnum = m![1].split(',').map(s => s.trim().replace(/^'|'$/g, ''));
    expect(serverEnum).toEqual([...MANUAL_OUTCOMES]);
  });
  for (const [name, options] of [['call', CALL_OUTCOME_OPTIONS], ['linkedin', LINKEDIN_OUTCOME_OPTIONS]] as const) {
    it(`${name}: every value is in the enum and ids are unique`, () => {
      for (const o of options) expect(MANUAL_OUTCOMES).toContain(o.value);
      expect(new Set(options.map(o => o.id)).size).toBe(options.length);
    });
    it(`${name}: reply requirement agrees with manualOutcomeIssue`, () => {
      const replyRequired = new Set(['positive', 'maybe', 'not_interested', 'replied']);
      for (const o of options) {
        expect(outcomeIssue(4, o, '') !== null).toBe(replyRequired.has(o.value));
        expect(outcomeIssue(4, o, '')).toBe(manualOutcomeIssue(4, o.value, ''));
        expect(outcomeIssue(4, o, 'Sure, call me')).toBeNull();
      }
    });
  }
  it('LinkedIn ids never collide with call ids', () => {
    const call = new Set(CALL_OUTCOME_OPTIONS.map(o => o.id));
    for (const o of LINKEDIN_OUTCOME_OPTIONS) expect(call.has(o.id)).toBe(false);
  });
  it('LinkedIn maps its labels to existing values; the connection request is not offered on 4/7/10', () => {
    const byLabel = Object.fromEntries(LINKEDIN_OUTCOME_OPTIONS.map(o => [o.label, o.value]));
    expect(byLabel).toEqual({
      'Commented / engaged on a post': 'no_answer', 'DM sent': 'no_answer',
      'Connected (request accepted)': 'connected', 'Meeting booked': 'meeting_booked', 'Positive reply': 'positive',
      'Maybe / later': 'maybe', 'Not interested (opts out & suppresses)': 'not_interested', 'Other reply': 'replied',
    });
    expect(defaultOutcomeId('call', 3)).toBe('no_answer');
  });
  it('LinkedIn defaults follow the step and are never connected', () => {
    expect(findOutcomeOption('linkedin', defaultOutcomeId('linkedin', 4), 4).label).toBe('Commented / engaged on a post');
    expect(findOutcomeOption('linkedin', defaultOutcomeId('linkedin', 7), 7).label).toBe('DM sent');
    expect(findOutcomeOption('linkedin', defaultOutcomeId('linkedin', 10), 10).label).toBe('DM sent');
    for (const n of [4, 7, 10, undefined]) {
      const o = findOutcomeOption('linkedin', defaultOutcomeId('linkedin', n), n);
      expect(o.value).not.toBe('connected');
      expect(outcomeIssue(n ?? 4, o, '')).toBeNull();
    }
  });
  it('touch 1 offers only the connection request, which the server accepts nowhere else', () => {
    expect(outcomeOptions('linkedin', 1)).toEqual([CONNECTION_REQUEST_OPTION]);
    expect(defaultOutcomeId('linkedin', 1)).toBe('connection_requested');
    const req = findOutcomeOption('linkedin', 'li_dm_sent', 1);
    expect(req.value).toBe('connection_requested');
    expect(outcomeIssue(1, req, '')).toBeNull();
    expect(outcomeIssue(4, req, '')).toContain('Only touch 1');
    for (const o of LINKEDIN_OUTCOME_OPTIONS) expect(outcomeIssue(1, o, 'Reply')).toContain('Touch 1');
    expect(outcomeNotes('linkedin', req, 'Sent from phone')).toBe('Sent from phone');
    expect(outcomeNotesPrefixLength('linkedin', req)).toBe(0);
  });
  it('touch 6 voicemail is still rejected for calls', () => {
    expect(outcomeIssue(6, findOutcomeOption('call', 'voicemail'), '')).toContain('no voicemail');
  });
  it('an unknown id falls back to the channel default', () => {
    expect(findOutcomeOption('linkedin', 'voicemail', 4).id).toBe('li_engaged');
    expect(findOutcomeOption('linkedin', 'voicemail', 7).id).toBe('li_dm_sent');
  });
  it('prefixes LinkedIn notes with the label, leaves call notes alone', () => {
    const dm = findOutcomeOption('linkedin', 'li_dm_sent');
    expect(outcomeNotes('linkedin', dm, '')).toBe('LinkedIn: DM sent');
    expect(outcomeNotes('linkedin', dm, 'Asked about POS')).toBe('LinkedIn: DM sent\nAsked about POS');
    expect(outcomeNotes('call', findOutcomeOption('call', 'no_answer'), 'Rang twice')).toBe('Rang twice');
  });
  it('keeps prefixed notes within the server 5000-character limit', () => {
    const dm = findOutcomeOption('linkedin', 'li_not_interested');
    const prefix = outcomeNotesPrefixLength('linkedin', dm);
    expect(prefix).toBe('LinkedIn: Not interested (opts out & suppresses)\n'.length);
    const fits = 'x'.repeat(NOTES_MAX - prefix);
    expect(outcomeNotes('linkedin', dm, fits)).toHaveLength(NOTES_MAX);
    expect(outcomeNotes('linkedin', dm, fits).endsWith('x')).toBe(true);
    expect(outcomeNotes('linkedin', dm, 'x'.repeat(NOTES_MAX))).toHaveLength(NOTES_MAX);
    expect(outcomeNotes('call', findOutcomeOption('call', 'no_answer'), 'x'.repeat(NOTES_MAX + 10))).toHaveLength(NOTES_MAX);
    expect(outcomeNotesPrefixLength('call', findOutcomeOption('call', 'no_answer'))).toBe(0);
  });
});
