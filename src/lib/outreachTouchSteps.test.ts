import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { UI_LABELS, sendWindowLabel, touchBlocker, touchSteps } from './outreachTouchSteps';
import { formatSendWindow, threadParentIssue } from './outreachTouchGuards';
import { LEAD_INTAKE_INTRO_NOTE, emailIssue } from '../../supabase/functions/_shared/outreach-policy';

const base = { hasLinkedIn: true, hasPhone: true };
const q = (label: string) => `“${label}”`;

describe('touchSteps', () => {
  it('touch 1: open the profile, request with no note, then click the touch-1 button', () => {
    const steps = touchSteps({ ...base, touchNumber: 1, channel: 'linkedin' });
    expect(steps).toEqual([
      `Click ${q('Open LinkedIn')} and send a connection request with no note and no message.`,
      `Come back and click ${q('Connection request sent')}.`,
    ]);
  });
  it('touch 1 without a saved profile starts by adding it', () => {
    const steps = touchSteps({ ...base, hasLinkedIn: false, touchNumber: 1, channel: 'linkedin' });
    expect(steps[0]).toBe(`Add their LinkedIn profile under Company research, then click ${q('Save company links')}.`);
    expect(steps[1]).toMatch(/^Open their LinkedIn profile/);
    expect(steps).toHaveLength(3);
  });
  it('LinkedIn 4/7/10 follow the template step and end with Log completed touch', () => {
    const s4 = touchSteps({ ...base, touchNumber: 4, channel: 'linkedin' });
    const s7 = touchSteps({ ...base, touchNumber: 7, channel: 'linkedin' });
    const s10 = touchSteps({ ...base, touchNumber: 10, channel: 'linkedin' });
    expect(s4[0]).toContain('Comment only if');
    expect(s7[0]).toContain('If you are connected, send the message');
    expect(s10[0]).toContain('No ask and no pitch');
    for (const s of [s4, s7, s10]) {
      expect(s.at(-2)).toBe(`If they replied, paste their exact words in ${q('Reply · exact words')} first.`);
      expect(s.at(-1)).toBe(`Choose what happened in the outcome list, then click ${q('Log completed touch')}.`);
    }
    expect(touchSteps({ ...base, hasLinkedIn: false, touchNumber: 4, channel: 'linkedin' })[0]).toContain('Company research');
  });
  it('calls: Quo, voicemail rule per touch, then log; touch 6 has no voicemail', () => {
    const s3 = touchSteps({ ...base, touchNumber: 3, channel: 'call' });
    const s6 = touchSteps({ ...base, touchNumber: 6, channel: 'call' });
    expect(s3[0]).toBe(`Click ${q('Open Quo call')} and use the call script below.`);
    expect(s3[1]).toContain('leave the voicemail');
    expect(s6[1]).toBe('Call at a different time slot from touch 3. Do not leave a voicemail.');
    expect(s6.at(-1)).toContain(q('Log completed touch'));
    expect(touchSteps({ ...base, hasPhone: false, touchNumber: 9, channel: 'call' })[0]).toContain('No phone number');
  });
  it('email: review, thread note for 5/11, then Approve & send with the window', () => {
    const s2 = touchSteps({ ...base, touchNumber: 2, channel: 'email' });
    const s5 = touchSteps({ ...base, touchNumber: 5, channel: 'email', threadTouch: 2 });
    expect(s2).toHaveLength(2);
    expect(s2[0]).toContain('under 90 words, with exactly one question');
    expect(s5[1]).toBe("This replies in touch 2's email thread.");
    expect(s5.at(-1)).toBe(`Click ${q('Approve & send')}. It sends from the assignee's Gmail, 16:00–20:00 SAST on working days.`);
  });
  it('a thread issue replaces Approve & send with the Skip instruction and drops the thread line', () => {
    const touch5 = { touch_number: 5, status: 'pending', thread_touch: 2 };
    const issue = threadParentIssue(touch5, [{ touch_number: 2, status: 'skipped' }]);
    const s = touchSteps({ ...base, touchNumber: 5, channel: 'email', threadTouch: 2, threadIssue: issue });
    expect(s).toEqual([
      'Review or edit the subject and draft below: under 90 words, with exactly one question.',
      `Add a reason under ${q('Skip / snooze reason')} and click ${q('Skip')}.`,
    ]);
    expect(s.join(' ')).not.toContain('Approve & send');
    expect(s.join(' ')).not.toContain('email thread');
  });
  it('flagged Lead Intake email whose draft fails emailIssue says Skip, not Approve & send', () => {
    const issue = emailIssue('', '');
    expect(issue).not.toBeNull();
    const s = touchSteps({ ...base, touchNumber: 5, channel: 'email', threadTouch: 2, flaggedLeadIntake: true, emailIssue: issue });
    expect(s).toEqual(['Lead Intake already sent the intro, so this touch is not needed.', `Add a reason under ${q('Skip / snooze reason')} and click ${q('Skip')}.`]);
    // A flagged touch is exempt from the thread rule, so a valid draft still uses Approve & send to skip.
    expect(touchSteps({ ...base, touchNumber: 5, channel: 'email', flaggedLeadIntake: true, emailIssue: null, threadIssue: threadParentIssue({ touch_number: 5, status: 'pending', thread_touch: 2, notes: LEAD_INTAKE_INTRO_NOTE }, []) }).at(-1)).toContain(q('Approve & send'));
  });
  it('touch 4 step mirrors the draft REP gate and prompt rule 28', () => {
    const s = touchSteps({ ...base, touchNumber: 4, channel: 'linkedin' });
    expect(s[0]).toBe(`Click ${q('Open LinkedIn')}. Comment only if they or the company posted on a related topic in the last 30 days. Otherwise skip, as the draft's REP line says; if it suggests liking a company post instead, do that.`);
    const prompt = readFileSync(resolve(__dirname, '../../supabase/functions/_shared/outreach-prompt.ts'), 'utf8');
    expect(prompt).toContain('posted in the last 30 days on a related topic. Otherwise skip.');
    expect(prompt).toContain('recommend skipping and liking a company post instead');
  });
  it('flagged Lead Intake email says Approve & send will skip it', () => {
    const s = touchSteps({ ...base, touchNumber: 5, channel: 'email', threadTouch: 2, flaggedLeadIntake: true });
    expect(s[0]).toBe(`Lead Intake already sent the intro; ${q('Approve & send')} will skip it.`);
    expect(s).toHaveLength(2);
  });
  it('every touch of the template yields 2–4 steps ending with its recording button', () => {
    const plan: [number, string, number | null][] = [[1, 'linkedin', null], [2, 'email', null], [3, 'call', null], [4, 'linkedin', null], [5, 'email', 2], [6, 'call', null], [7, 'linkedin', null], [8, 'email', null], [9, 'call', null], [10, 'linkedin', null], [11, 'email', 8], [12, 'email', null]];
    for (const [n, channel, thread] of plan) for (const hasLinkedIn of [true, false]) for (const hasPhone of [true, false]) {
      const s = touchSteps({ touchNumber: n, channel, threadTouch: thread, hasLinkedIn, hasPhone });
      expect(s.length).toBeGreaterThanOrEqual(2); expect(s.length).toBeLessThanOrEqual(4);
      const button = n === 1 ? UI_LABELS.connectionSent : channel === 'email' ? UI_LABELS.approveSend : UI_LABELS.logTouch;
      expect(s.at(-1)).toContain(q(button));
    }
  });
});

describe('touchBlocker', () => {
  const ok = { enrollmentStatus: 'active', mine: true, due: true, dueLabel: 'Dec 1, 9:00 AM CT' };
  it('is null when it is the rep’s turn', () => { expect(touchBlocker(ok)).toBeNull(); });
  it('explains each disabled state, most fundamental first', () => {
    expect(touchBlocker({ ...ok, enrollmentStatus: 'paused', mine: false })).toContain('paused');
    expect(touchBlocker({ ...ok, enrollmentStatus: 'not_interested' })).toContain('stopped (not interested)');
    expect(touchBlocker({ ...ok, mine: false, assigneeName: 'Ann' })).toBe('Assigned to Ann; only they can record this touch.');
    expect(touchBlocker({ ...ok, earlierPending: 2, due: false })).toBe('Finish touch 2 first.');
    expect(touchBlocker({ ...ok, due: false })).toBe('Not due until Dec 1, 9:00 AM CT.');
  });
  it('a closed send window says when Approve & send opens, using the shared window label', () => {
    const label = sendWindowLabel(formatSendWindow(new Date('2026-12-01T14:00:00Z')));
    expect(label).toBe('Tue 1 Dec, 16:00–20:00 SAST');
    expect(touchBlocker({ ...ok, windowLabel: label })).toBe('Approve & send opens Tue 1 Dec, 16:00–20:00 SAST.');
    expect(sendWindowLabel(null)).toBe('on the next working day, 16:00–20:00 SAST');
    // Earlier, more fundamental blockers still win (Skip is hidden while paused).
    expect(touchBlocker({ ...ok, enrollmentStatus: 'paused', windowLabel: label })).toContain('paused');
    expect(touchBlocker({ ...ok, due: false, windowLabel: label })).toContain('Not due');
  });
});

describe('UI_LABELS are the real button text', () => {
  const src = readFileSync(resolve(__dirname, '../components/outreach/CadenceWorkspace.tsx'), 'utf8');
  for (const [key, label] of Object.entries(UI_LABELS)) {
    if (key === 'outcomePlaceholder') continue;
    it(`${key} ("${label}") is rendered from UI_LABELS, not retyped`, () => {
      expect(src).toContain(`UI_LABELS.${key}`);
      expect(src).not.toContain(`>${label}<`);
      expect(src).not.toContain(`'${label}'`);
    });
  }
});
