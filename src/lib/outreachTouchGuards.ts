// Client-side guards for a single cadence touch in ContactCadence. Pure functions:
// no React, no Supabase. The server (outreach-execute) still enforces every rule;
// these exist so the rep sees why a button is disabled instead of a failed send.
import { CONNECTION_REQUESTED, LEAD_INTAKE_INTRO_FLAG, manualOutcomeIssue, outreachWindow } from '../../supabase/functions/_shared/outreach-policy';
import { isUnsubscribeRequest } from '../../supabase/functions/_shared/outreach-suppression';
import { isManualMessageId } from '../../supabase/functions/_shared/outreach-sync';

const CAPE_TZ = 'Africa/Johannesburg';
/** South Africa has no DST: SAST is always UTC+2. */
const SAST_OFFSET_HOURS = 2;
export const SEND_WINDOW_START_HOUR = 16;

// ---------------------------------------------------------------- opt-out replies

/** True when the reply text, on its own, reads as an unsubscribe / remove-me request. */
export function replyReadsAsOptOut(reply: string | null | undefined): boolean {
  return isUnsubscribeRequest(null, reply ?? null);
}

// ---------------------------------------------------------------- Lead Intake flagged touches

/**
 * Lead Intake already sent this lead an intro, so touches 2/5 carry LEAD_INTAKE_INTRO_FLAG.
 * The server's send action skips such a touch before checking the window or the thread
 * parent, so neither may block Approve & send on it.
 */
export function isLeadIntakeFlagged(touch: { notes?: string | null } | null | undefined): boolean {
  return (touch?.notes || '').startsWith(LEAD_INTAKE_INTRO_FLAG);
}

/** True when the send window should disable Approve & send for this touch. */
export function windowBlocksSend(touch: { notes?: string | null } | null | undefined, windowOpen: boolean): boolean {
  return !windowOpen && !isLeadIntakeFlagged(touch);
}

// ---------------------------------------------------------------- threaded emails

export type ThreadTouchFields = {
  touch_number: number;
  status: string;
  thread_touch?: number | null;
  notes?: string | null;
  provider_message_id?: string | null;
  provider_thread_id?: string | null;
};

const SKIP_HINT_ACTIVE = 'Add a reason and Skip this touch below.';
// Skip only renders while the enrolment is active, so a paused cadence must be resumed first.
const RESUME_SKIP_HINT = 'Resume the cadence, then add a reason and Skip this touch.';

/**
 * Why a threaded email touch (touch.thread_touch set, e.g. 5 replies to 2) cannot be
 * sent, or null when it can. Mirrors outreach-execute: the parent must exist and carry
 * both provider_message_id and provider_thread_id. A `sending:` claim is not a message id.
 */
export function threadParentIssue(touch: ThreadTouchFields | null | undefined, touches: ThreadTouchFields[], enrollmentStatus = 'active'): string | null {
  if (!touch?.thread_touch || isLeadIntakeFlagged(touch)) return null;
  const n = touch.thread_touch;
  const SKIP_HINT = enrollmentStatus === 'active' ? SKIP_HINT_ACTIVE : RESUME_SKIP_HINT;
  const parent = touches.find(t => t.touch_number === n);
  if (!parent) return `Touch ${n} is missing, so there is no thread to reply in. ${SKIP_HINT}`;
  if (parent.status === 'skipped') return `Touch ${n} was skipped, so there is no thread to reply in. ${SKIP_HINT}`;
  if (parent.status === 'pending') {
    return parent.provider_message_id?.startsWith('sending:')
      ? `Touch ${n}'s send is unconfirmed, so there is no thread to reply in yet. Resolve touch ${n} first.`
      : `Touch ${n} has not been sent yet, so there is no thread to reply in. Send touch ${n} first.`;
  }
  if (parent.status !== 'completed') return `Touch ${n} is ${parent.status}, so there is no thread to reply in. ${SKIP_HINT}`;
  // Marked done by hand: there is no Gmail thread, so the server sends this one as a new email.
  if (isManualMessageId(parent.provider_message_id)) return null;
  if (!parent.provider_message_id || parent.provider_message_id.startsWith('sending:') || !parent.provider_thread_id) {
    return `Touch ${n} has no confirmed Gmail message on record, so there is no thread to reply in. ${SKIP_HINT}`;
  }
  return null;
}

// ---------------------------------------------------------------- send window

/** YYYY-MM-DD in Cape Town, the format outreach_working_day(d date) takes. */
export function capeDate(now: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: CAPE_TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

function capeHour(now: Date): number {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone: CAPE_TZ, hour: '2-digit', hourCycle: 'h23' }).format(now));
}

function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

function windowStart(date: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, SEND_WINDOW_START_HOUR - SAST_OFFSET_HOURS));
}

/** Today and the following `count - 1` Cape Town dates. */
export function capeDates(now: Date, count: number): string[] {
  const start = capeDate(now);
  return Array.from({ length: count }, (_, i) => addDays(start, i));
}

/** Weekday-only fallback for when the holiday RPC is unavailable. */
export function isWeekday(date: string): boolean {
  const [y, m, d] = date.split('-').map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return dow !== 0 && dow !== 6;
}

/** Same rule as the server: inside 16:00–20:00 Cape Town on a working day. */
export function inSendWindow(now: Date, workingToday: boolean): boolean {
  return workingToday && outreachWindow(now);
}

/**
 * Start of the next send window: `now` when already inside one, today's 16:00 SAST
 * when it is earlier on a working day, else 16:00 SAST on the next working day.
 * Null if no working day is found within `horizonDays`.
 */
export function nextSendWindow(now: Date, isWorkingDay: (capeDate: string) => boolean, horizonDays = 60): Date | null {
  const today = capeDate(now);
  const workingToday = isWeekday(today) && isWorkingDay(today);
  if (inSendWindow(now, workingToday)) return now;
  if (workingToday && capeHour(now) < SEND_WINDOW_START_HOUR) return windowStart(today);
  for (let i = 1; i <= horizonDays; i++) {
    const date = addDays(today, i);
    if (isWeekday(date) && isWorkingDay(date)) return windowStart(date);
  }
  return null;
}

/** "Mon 30 Nov, 16:00–20:00 SAST". */
export function formatSendWindow(start: Date): string {
  const day = new Intl.DateTimeFormat('en-GB', { timeZone: CAPE_TZ, weekday: 'short', day: 'numeric', month: 'short' }).format(start).replace(',', '');
  return `${day}, 16:00–20:00 SAST`;
}

// ---------------------------------------------------------------- manual outcomes

/** Must equal the `complete` action's zod enum in supabase/functions/outreach-execute/index.ts (a test checks). */
export const MANUAL_OUTCOMES = ['connection_requested', 'no_answer', 'voicemail', 'connected', 'meeting_booked', 'positive', 'maybe', 'not_interested', 'replied'] as const;
export type ManualOutcome = typeof MANUAL_OUTCOMES[number];
export type OutcomeOption = { id: string; label: string; value: ManualOutcome };

export const CALL_OUTCOME_OPTIONS: readonly OutcomeOption[] = [
  { id: 'no_answer', label: 'No answer', value: 'no_answer' },
  { id: 'voicemail', label: 'Voicemail left', value: 'voicemail' },
  { id: 'connected', label: 'Connected / engaged', value: 'connected' },
  { id: 'meeting_booked', label: 'Meeting booked', value: 'meeting_booked' },
  { id: 'positive', label: 'Positive reply', value: 'positive' },
  { id: 'maybe', label: 'Maybe / interested later', value: 'maybe' },
  { id: 'not_interested', label: 'Not interested', value: 'not_interested' },
  { id: 'replied', label: 'Other reply', value: 'replied' },
];

/** Touch 1 only: the server accepts nothing but connection_requested there, and it nowhere else. */
export const CONNECTION_REQUEST_OPTION: OutcomeOption = { id: 'connection_requested', label: 'Connection request sent', value: CONNECTION_REQUESTED as ManualOutcome };

// LinkedIn engagement touches (4/7/10). The connection request itself is touch 1's, so it is not offered here.
// TODO(follow-up): several LinkedIn actions share an enum value (engaged / DM sent both
// record as no_answer). Telling them apart in analytics needs the `complete`
// enum in outreach-execute extended; until then the label is kept in the touch notes.
export const LINKEDIN_OUTCOME_OPTIONS: readonly OutcomeOption[] = [
  { id: 'li_engaged', label: 'Commented / engaged on a post', value: 'no_answer' },
  { id: 'li_dm_sent', label: 'DM sent', value: 'no_answer' },
  { id: 'li_connected', label: 'Connected (request accepted)', value: 'connected' },
  { id: 'li_meeting_booked', label: 'Meeting booked', value: 'meeting_booked' },
  { id: 'li_positive', label: 'Positive reply', value: 'positive' },
  { id: 'li_maybe', label: 'Maybe / later', value: 'maybe' },
  { id: 'li_not_interested', label: 'Not interested (opts out & suppresses)', value: 'not_interested' },
  { id: 'li_other_reply', label: 'Other reply', value: 'replied' },
];

/**
 * Default per LinkedIn step, from outreach_touch_template(): 4 "Comment on a recent post",
 * 7 "DM if connected; otherwise comment", 10 "Share a useful point without an ask".
 */
const LINKEDIN_DEFAULT_BY_TOUCH: Record<number, string> = { 4: 'li_engaged', 7: 'li_dm_sent', 10: 'li_dm_sent' };

export function outcomeOptions(channel: string | null | undefined, touchNumber?: number | null): readonly OutcomeOption[] {
  if (touchNumber === 1) return [CONNECTION_REQUEST_OPTION];
  return channel === 'linkedin' ? LINKEDIN_OUTCOME_OPTIONS : CALL_OUTCOME_OPTIONS;
}

export function defaultOutcomeId(channel: string | null | undefined, touchNumber?: number | null): string {
  if (touchNumber === 1) return CONNECTION_REQUEST_OPTION.id;
  if (channel === 'linkedin') return LINKEDIN_DEFAULT_BY_TOUCH[touchNumber ?? 0] ?? 'li_engaged';
  return outcomeOptions(channel, touchNumber)[0].id;
}

export function findOutcomeOption(channel: string | null | undefined, id: string, touchNumber?: number | null): OutcomeOption {
  const options = outcomeOptions(channel, touchNumber);
  return options.find(o => o.id === id) ?? options.find(o => o.id === defaultOutcomeId(channel, touchNumber)) ?? options[0];
}

/** LinkedIn engagement outcomes carry a "LinkedIn: <label>" notes prefix; touch 1's request does not (as on main). */
function prefixed(channel: string | null | undefined, option: OutcomeOption): boolean {
  return channel === 'linkedin' && option.value !== CONNECTION_REQUESTED;
}

/** Same rule the server applies, so the button state cannot disagree with it. */
export function outcomeIssue(touchNumber: number, option: OutcomeOption, reply: string): string | null {
  return manualOutcomeIssue(touchNumber, option.value, reply);
}

/** outreach-execute's `text` schema: z.string().max(5000). */
export const NOTES_MAX = 5000;

/** Characters outcomeNotes() adds in front of the rep's notes ("LinkedIn: <label>\n"); 0 for calls and touch 1. */
export function outcomeNotesPrefixLength(channel: string | null | undefined, option: OutcomeOption): number {
  return prefixed(channel, option) ? `LinkedIn: ${option.label}\n`.length : 0;
}

/**
 * Notes sent with `complete`. LinkedIn notes lead with the chosen label so intent survives in
 * the timeline. The result never exceeds NOTES_MAX: the rep's notes are trimmed to fit.
 */
export function outcomeNotes(channel: string | null | undefined, option: OutcomeOption, notes: string): string {
  if (!prefixed(channel, option)) return notes.slice(0, NOTES_MAX);
  const prefix = `LinkedIn: ${option.label}`;
  return notes.trim() ? `${prefix}\n${notes}`.slice(0, NOTES_MAX) : prefix;
}
