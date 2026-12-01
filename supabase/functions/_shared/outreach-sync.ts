// Mailbox sync and manual completion for the 12-touch cadence.
//
// Pure TypeScript (no npm:/jsr:/Deno imports) so vitest can import it.
//
// "Sync with Gmail" reads the assigned rep's Sent folder for messages to the
// contact and records them against the cadence's email touches in order: the
// first unrecorded sent email becomes the next pending email touch, the next
// one the email touch after that, and so on. The DB only lets a touch finish
// once every earlier touch is completed or skipped, so any pending call /
// LinkedIn step that sits before a matched email is skipped, and the preview
// names each one before anything is written.

import { LEAD_INTAKE_INTRO_FLAG } from './outreach-policy.ts';

/** Outcome for a touch the rep marked done without logging details. */
export const MANUAL_OUTCOME = 'completed_manually';
/** Outcome for an email touch matched to a message found in the rep's Gmail Sent folder. */
export const SYNCED_OUTCOME = 'synced_from_gmail';
/**
 * Placeholder provider_message_id for an email touch marked done by hand. The DB
 * requires one to complete an email touch; this prefix tells the send path there is
 * no Gmail message to thread a follow-up onto.
 */
export const MANUAL_MESSAGE_PREFIX = 'manual:';
export const manualMessageId = (touchId: string) => `${MANUAL_MESSAGE_PREFIX}${touchId}`;
export const isManualMessageId = (id: string | null | undefined) => !!id && id.startsWith(MANUAL_MESSAGE_PREFIX);

export type SyncTouch = { id: string; touch_number: number; channel: string; status: string; provider_message_id?: string | null; notes?: string | null; title?: string | null };
export type SentMessage = { id: string; threadId: string; sentAt: number; subject: string };
export type SyncMatch = { touchId: string; touchNumber: number; title: string; messageId: string; threadId: string; sentAt: number; subject: string };
export type SyncSkip = { touchId: string; touchNumber: number; channel: string; title: string };
export type SyncPlan = { matches: SyncMatch[]; skips: SyncSkip[]; unmatched: number; issue: string | null };

/** Gmail search for messages the rep sent to the contact since enrolment. Null when the inputs are unusable. */
export function sentMailSearch(email: string, enrolledAt: string | null | undefined): string | null {
  const address = email.trim().toLowerCase();
  const seconds = enrolledAt ? Math.floor(Date.parse(enrolledAt) / 1000) : NaN;
  if (!/^[^\s@"'<>()]+@[^\s@"'<>()]+$/.test(address) || !Number.isFinite(seconds) || seconds <= 0) return null;
  return `in:sent to:${address} after:${seconds}`;
}

/**
 * Plans which sent messages complete which email touches. Messages already on a
 * touch are ignored; the rest pair, oldest first, with pending email touches in
 * touch order. Lead Intake flagged touches are never a target (they are skipped).
 */
export function planMailboxSync(touches: SyncTouch[], sent: SentMessage[]): SyncPlan {
  const ordered = [...touches].sort((a, b) => a.touch_number - b.touch_number);
  if (ordered.some(t => t.status === 'pending' && (t.provider_message_id || '').startsWith('sending:'))) {
    return { matches: [], skips: [], unmatched: 0, issue: 'An email send is still unconfirmed. Resolve it before syncing.' };
  }
  const recorded = new Set(ordered.map(t => t.provider_message_id).filter(Boolean));
  const fresh = sent.filter(m => !recorded.has(m.id)).sort((a, b) => a.sentAt - b.sentAt || a.id.localeCompare(b.id));
  const targets = ordered.filter(t => t.channel === 'email' && t.status === 'pending' && !(t.notes || '').startsWith(LEAD_INTAKE_INTRO_FLAG));
  const matches: SyncMatch[] = fresh.slice(0, targets.length).map((m, i) => ({
    touchId: targets[i].id, touchNumber: targets[i].touch_number, title: targets[i].title || `Touch ${targets[i].touch_number}`,
    messageId: m.id, threadId: m.threadId, sentAt: m.sentAt, subject: m.subject,
  }));
  const last = matches.length ? matches[matches.length - 1].touchNumber : 0;
  const matched = new Set(matches.map(m => m.touchId));
  const skips = ordered
    .filter(t => t.status === 'pending' && t.touch_number < last && !matched.has(t.id))
    .map(t => ({ touchId: t.id, touchNumber: t.touch_number, channel: t.channel, title: t.title || `Touch ${t.touch_number}` }));
  return { matches, skips, unmatched: Math.max(0, fresh.length - targets.length), issue: null };
}

/** Stable fingerprint of a plan, so "apply" only writes what the rep previewed. */
export function planKey(plan: Pick<SyncPlan, 'matches' | 'skips'>): string {
  return [...plan.matches.map(m => `${m.touchNumber}=${m.messageId}`), ...plan.skips.map(s => `${s.touchNumber}=skip`)].join(',');
}
