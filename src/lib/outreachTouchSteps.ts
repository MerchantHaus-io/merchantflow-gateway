// The "What to do" list shown under each touch header in ContactCadence. Pure: no React.
// Wording follows the cadence template (outreach_touch_template(), drizzle 0001) and the
// per-touch intent in supabase/functions/_shared/outreach-prompt.ts. It describes the UI;
// it does not add policy. Button / field names come from UI_LABELS, which the JSX also
// renders, so a step can never name a button that does not exist (a test pins them).

import { LINKEDIN_OUTCOME_OPTIONS } from './outreachTouchGuards';

/** The outcome option touch 4 records when the rep comments or likes a post (label from the option table). */
export const ENGAGED_OUTCOME_LABEL = LINKEDIN_OUTCOME_OPTIONS.find(o => o.id === 'li_engaged')!.label;

export const UI_LABELS = {
  connectionSent: 'Connection request sent',
  logTouch: 'Log completed touch',
  approveSend: 'Approve & send',
  openQuo: 'Open Quo call',
  openLinkedIn: 'Open LinkedIn',
  addLinkedIn: 'Add LinkedIn profile',
  saveLinks: 'Save company links',
  reply: 'Reply · exact words',
  skip: 'Skip',
  skipReason: 'Skip / snooze reason',
  outcomePlaceholder: 'outcome list',
} as const;

/** The send-window text shared by the steps box and the note beside Approve & send. */
export function sendWindowLabel(nextWindowFormatted: string | null): string {
  return nextWindowFormatted ?? 'on the next working day, 16:00–20:00 SAST';
}

export type TouchStepsInput = {
  touchNumber: number;
  channel: string;
  threadTouch?: number | null;
  hasLinkedIn: boolean;
  hasPhone: boolean;
  flaggedLeadIntake?: boolean;
  /** threadParentIssue() for this touch: there is no thread to reply in, so it cannot be sent. */
  threadIssue?: string | null;
  /** emailIssue(subject, draft): Approve & send is disabled until it clears. */
  emailIssue?: string | null;
};

const q = (label: string) => `“${label}”`;

/**
 * 2–4 short, numbered-list steps for a pending touch (touch 4 has up to 5, one per branch of its
 * REP gate), naming only controls that exist in the panel.
 */
export function touchSteps({ touchNumber, channel, threadTouch, hasLinkedIn, hasPhone, flaggedLeadIntake, threadIssue, emailIssue }: TouchStepsInput): string[] {
  const L = UI_LABELS;
  const addProfile = `Add their LinkedIn profile under Company research, then click ${q(L.saveLinks)}.`;
  const openProfile = hasLinkedIn ? `Click ${q(L.openLinkedIn)}` : 'Open their LinkedIn profile';
  const recordManual = `Choose what happened in the ${L.outcomePlaceholder}, then click ${q(L.logTouch)}.`;
  const skipStep = `Add a reason under ${q(L.skipReason)} and click ${q(L.skip)}.`;
  const pasteReply = `If they replied, paste their exact words in ${q(L.reply)} first.`;

  if (channel === 'linkedin' && touchNumber === 1) {
    return [
      ...(hasLinkedIn ? [] : [addProfile]),
      `${openProfile} and send a connection request with no note and no message.`,
      `Come back and click ${q(L.connectionSent)}.`,
    ];
  }
  if (channel === 'linkedin' && touchNumber === 4) {
    // The draft's REP gate (prompt touch 4: "Comment only if … posted in the last 30 days on a related
    // topic. Otherwise skip.") and rule 28 ("recommend skipping and liking a company post instead").
    const logEngaged = `choose ${q(ENGAGED_OUTCOME_LABEL)} and click ${q(L.logTouch)}`;
    return [
      ...(hasLinkedIn ? [] : [addProfile]),
      `${openProfile}. Comment only if they or the company posted on a related topic in the last 30 days, then ${logEngaged}.`,
      `If the draft suggests liking a company post instead, like it, then ${logEngaged}.`,
      `Otherwise add a reason under ${q(L.skipReason)} and click ${q(L.skip)}.`,
      `If they replied, paste their exact words in ${q(L.reply)} before you log.`,
    ];
  }
  if (channel === 'linkedin') {
    const action = touchNumber === 7
        ? `${openProfile}. If you are connected, send the message from the draft; if not, like a recent company post.`
        : touchNumber === 10
          ? `${openProfile} and share the useful point from the draft. No ask and no pitch.`
          : `${openProfile} and do this step from the draft.`;
    return [...(hasLinkedIn ? [] : [addProfile]), action, pasteReply, recordManual];
  }
  if (channel === 'call') {
    const dial = hasPhone
      ? `Click ${q(L.openQuo)} and use the call script below.`
      : 'No phone number is saved for this contact, so there is nothing to dial from here.';
    const voicemail = touchNumber === 6
      ? 'Call at a different time slot from touch 3. Do not leave a voicemail.'
      : 'If nobody answers, leave the voicemail from the script (under 20 seconds).';
    return [dial, voicemail, pasteReply, recordManual];
  }
  // Email
  if (flaggedLeadIntake && emailIssue) {
    // Approve & send is disabled (and the server rejects a blank subject), so it cannot do the skip.
    return ['Lead Intake already sent the intro, so this touch is not needed.', skipStep];
  }
  if (flaggedLeadIntake) {
    return [
      `Lead Intake already sent the intro; ${q(L.approveSend)} will skip it.`,
      `Click ${q(L.approveSend)} to skip this touch and move on.`,
    ];
  }
  if (threadIssue) {
    // No thread to reply in: the send cannot happen, so Skip is the only step.
    return [skipStep];
  }
  return [
    'Review or edit the subject and draft below: under 90 words, with exactly one question.',
    ...(threadTouch ? [`This replies in touch ${threadTouch}'s email thread.`] : []),
    `Click ${q(L.approveSend)}. It sends from the assignee's Gmail, 16:00–20:00 SAST on working days.`,
  ];
}

export type TouchBlockerInput = {
  enrollmentStatus: string;
  mine: boolean;
  assigneeName?: string | null;
  /** Number of an earlier touch that is still pending, if any. */
  earlierPending?: number | null;
  due: boolean;
  dueLabel: string;
  /** emailIssue() for a non-flagged email touch with no thread issue; otherwise omit. */
  draftIssue?: string | null;
  /** sendWindowLabel() when the send window blocks Approve & send on this touch; otherwise omit. */
  windowLabel?: string | null;
};

/** One line explaining why this pending touch's buttons are disabled, or null when it is the rep's turn. */
export function touchBlocker({ enrollmentStatus, mine, assigneeName, earlierPending, due, dueLabel, draftIssue, windowLabel }: TouchBlockerInput): string | null {
  if (enrollmentStatus === 'paused') return 'The cadence is paused. Resume it to act on this touch.';
  if (enrollmentStatus !== 'active') return `The cadence has stopped (${enrollmentStatus.replace(/_/g, ' ')}), so this touch cannot be recorded.`;
  if (!mine) return `Assigned to ${assigneeName || 'another teammate'}; only they can record this touch.`;
  if (earlierPending) return `Finish touch ${earlierPending} first.`;
  if (!due) return `Not due until ${dueLabel}.`;
  if (draftIssue) return `Fix the draft first: ${draftIssue}.`;
  if (windowLabel) return `${UI_LABELS.approveSend} opens ${windowLabel}.`;
  return null;
}

/**
 * Whether the "Next send window" note shows beside Approve & send: only when the window is what
 * blocks the send. Not for a touch that is not due yet, nor one that must be skipped (thread issue).
 */
export function showWindowNote({ windowBlocked, due, threadIssue }: { windowBlocked: boolean; due: boolean; threadIssue?: string | null }): boolean {
  return windowBlocked && due && !threadIssue;
}
