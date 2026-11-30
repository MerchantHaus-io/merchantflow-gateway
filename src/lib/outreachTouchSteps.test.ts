import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ENGAGED_OUTCOME_LABEL, UI_LABELS, sendWindowLabel, showWindowNote, touchBlocker, touchSteps } from './outreachTouchSteps';
import { LINKEDIN_OUTCOME_OPTIONS, formatSendWindow, threadParentIssue } from './outreachTouchGuards';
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
  it('LinkedIn 7/10 follow the template step and end with Log completed touch', () => {
    const s7 = touchSteps({ ...base, touchNumber: 7, channel: 'linkedin' });
    const s10 = touchSteps({ ...base, touchNumber: 10, channel: 'linkedin' });
    expect(s7[0]).toContain('If you are connected, send the message');
    expect(s10[0]).toContain('No ask and no pitch');
    for (const s of [s7, s10]) {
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
  it('a thread issue leaves only the Skip step: no review, no thread line, no Approve & send', () => {
    const touch5 = { touch_number: 5, status: 'pending', thread_touch: 2 };
    const issue = threadParentIssue(touch5, [{ touch_number: 2, status: 'skipped' }]);
    const s = touchSteps({ ...base, touchNumber: 5, channel: 'email', threadTouch: 2, threadIssue: issue });
    expect(s).toEqual([`Add a reason under ${q('Skip / snooze reason')} and click ${q('Skip')}.`]);
    expect(s.join(' ')).not.toContain('Review or edit');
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
  it('touch 4: every branch of the REP gate (prompt touch 4 + rule 28) names a real control', () => {
    expect(ENGAGED_OUTCOME_LABEL).toBe(LINKEDIN_OUTCOME_OPTIONS.find(o => o.id === 'li_engaged')!.label);
    const log = `choose ${q(ENGAGED_OUTCOME_LABEL)} and click ${q('Log completed touch')}`;
    const s = touchSteps({ ...base, touchNumber: 4, channel: 'linkedin' });
    expect(s).toEqual([
      `Click ${q('Open LinkedIn')}. Comment only if they or the company posted on a related topic in the last 30 days, then ${log}.`,
      `If the draft suggests liking a company post instead, like it, then ${log}.`,
      `Otherwise add a reason under ${q('Skip / snooze reason')} and click ${q('Skip')}.`,
      `If they replied, paste their exact words in ${q('Reply · exact words')} before you log.`,
    ]);
    const noProfile = touchSteps({ ...base, hasLinkedIn: false, touchNumber: 4, channel: 'linkedin' });
    expect(noProfile).toHaveLength(5);
    expect(noProfile[0]).toContain('Company research');
    // Every quoted control is either a UI_LABELS control or a real outcome option.
    const known = new Set<string>([...Object.values(UI_LABELS), ...LINKEDIN_OUTCOME_OPTIONS.map(o => o.label)]);
    for (const step of noProfile) for (const m of step.matchAll(/“([^”]+)”/g)) expect(known.has(m[1])).toBe(true);
    const prompt = readFileSync(resolve(__dirname, '../../supabase/functions/_shared/outreach-prompt.ts'), 'utf8');
    expect(prompt).toContain('posted in the last 30 days on a related topic. Otherwise skip.');
    expect(prompt).toContain('recommend skipping and liking a company post instead');
  });
  it('flagged Lead Intake email says Approve & send will skip it', () => {
    const s = touchSteps({ ...base, touchNumber: 5, channel: 'email', threadTouch: 2, flaggedLeadIntake: true });
    expect(s[0]).toBe(`Lead Intake already sent the intro; ${q('Approve & send')} will skip it.`);
    expect(s).toHaveLength(2);
  });
  it('every touch of the template yields 2–4 steps ending with its recording button (touch 4: up to 5, with log and skip)', () => {
    const plan: [number, string, number | null][] = [[1, 'linkedin', null], [2, 'email', null], [3, 'call', null], [4, 'linkedin', null], [5, 'email', 2], [6, 'call', null], [7, 'linkedin', null], [8, 'email', null], [9, 'call', null], [10, 'linkedin', null], [11, 'email', 8], [12, 'email', null]];
    for (const [n, channel, thread] of plan) for (const hasLinkedIn of [true, false]) for (const hasPhone of [true, false]) {
      const s = touchSteps({ touchNumber: n, channel, threadTouch: thread, hasLinkedIn, hasPhone });
      if (n === 4) { expect(s.length).toBeLessThanOrEqual(5); expect(s.join(' ')).toContain(q(UI_LABELS.logTouch)); expect(s.join(' ')).toContain(q(UI_LABELS.skip)); continue; }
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
  it('a failing draft says fix it first, after the turn blockers and before the window', () => {
    const issue = emailIssue('Hello', 'Hi there');
    expect(touchBlocker({ ...ok, draftIssue: issue })).toBe('Fix the draft first: Include exactly one question.');
    expect(touchBlocker({ ...ok, draftIssue: issue, windowLabel: 'Tue 1 Dec, 16:00–20:00 SAST' })).toBe('Fix the draft first: Include exactly one question.');
    expect(touchBlocker({ ...ok, due: false, draftIssue: issue })).toContain('Not due');
    expect(touchBlocker({ ...ok, mine: false, draftIssue: issue })).toContain('Assigned to');
    expect(touchBlocker({ ...ok, earlierPending: 3, draftIssue: issue })).toBe('Finish touch 3 first.');
    expect(touchBlocker({ ...ok, enrollmentStatus: 'paused', draftIssue: issue })).toContain('paused');
  });
});

describe('showWindowNote', () => {
  it('shows only when the window is what blocks a due, sendable touch', () => {
    expect(showWindowNote({ windowBlocked: true, due: true })).toBe(true);
    expect(showWindowNote({ windowBlocked: false, due: true })).toBe(false);
    expect(showWindowNote({ windowBlocked: true, due: false })).toBe(false);
    expect(showWindowNote({ windowBlocked: true, due: true, threadIssue: 'Touch 2 was skipped…' })).toBe(false);
  });
});

describe('UI_LABELS are the real button text', () => {
  const src = readFileSync(resolve(__dirname, '../components/outreach/CadenceWorkspace.tsx'), 'utf8');
  // Where each label must be rendered from the constant, in the real markup. \b stops UI_LABELS.skip matching skipReason.
  const rendered: Record<string, RegExp> = {
    connectionSent: /\?\s*UI_LABELS\.connectionSent\b\s*:\s*UI_LABELS\.logTouch\b\s*\}<\/Button>/,
    logTouch: /\?\s*UI_LABELS\.connectionSent\b\s*:\s*UI_LABELS\.logTouch\b\s*\}<\/Button>/,
    approveSend: /<Send className="h-4 w-4" \/>\{UI_LABELS\.approveSend\b\}<\/Button>/,
    openQuo: /<Phone className="h-4 w-4" \/>\{UI_LABELS\.openQuo\b\}<\/Button>/,
    openLinkedIn: /<Linkedin className="h-4 w-4" \/>\{UI_LABELS\.openLinkedIn\b\}<ExternalLink className="h-3 w-3" \/><\/a><\/Button>/,
    addLinkedIn: /<Linkedin className="h-4 w-4" \/>\{UI_LABELS\.addLinkedIn\b\}<\/Button>/,
    saveLinks: /'Company links saved'\)\}>\{UI_LABELS\.saveLinks\b\}<\/Button>/,
    skip: /<SkipForward className="h-4 w-4" \/>\{UI_LABELS\.skip\b\}<\/Button>/,
    reply: /<Label htmlFor=\{`\$\{uid\}-touch-reply`\}>\{UI_LABELS\.reply\b\}<\/Label>/,
    skipReason: /<Label htmlFor=\{`\$\{uid\}-touch-reason`\}>\{UI_LABELS\.skipReason\b\}<\/Label>/,
  };
  it('covers every control label', () => {
    expect(Object.keys(rendered).sort()).toEqual(Object.keys(UI_LABELS).filter(k => k !== 'outcomePlaceholder').sort());
  });
  for (const [key, re] of Object.entries(rendered)) {
    const label = UI_LABELS[key as keyof typeof UI_LABELS];
    it(`${key} ("${label}") is rendered from UI_LABELS.${key}`, () => { expect(src).toMatch(re); });
    it(`${key} ("${label}") is not retyped as a literal`, () => {
      for (const copy of [`'${label}'`, `"${label}"`, `\`${label}\``, `>${label}<`, `${label}</Button>`, `${label}</Label>`]) expect(src).not.toContain(copy);
    });
  }
});
