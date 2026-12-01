import { buildQueue, chicagoDayBounds, queueCounts, type QueueContact, type QueueCounts, type QueueEnrollment, type QueueItem, type QueueTouch } from './outreachQueue';
import { nextTouch } from './outreachCadence';

/**
 * The home screen's view of a rep's outreach cadences, across every campaign.
 *
 * Built on buildQueue()/queueCounts() — the same functions the Outreach task
 * queue calls — so the home screen and the queue cannot disagree about what is
 * overdue or due today. Day boundaries are America/Chicago.
 */

export type HomeEnrollment = QueueEnrollment & { campaign_id: string };
export type HomeCampaign = { id: string; name: string };

export type HomeOutreachItem = QueueItem & { campaignId: string; campaignName: string };

export type CampaignLoad = {
  campaignId: string;
  campaignName: string;
  overdue: number;
  /** Due by end of today, overdue included. */
  today: number;
  /** Next touch falls after today but within the next seven days. */
  upcoming: number;
};

export type HomeOutreach = {
  counts: QueueCounts;
  /** Next touch falls after today but within the next seven days. */
  upcoming: number;
  /** Active enrollments assigned to the user. */
  activeEnrollments: number;
  /** Everything due by end of today, overdue first. */
  items: HomeOutreachItem[];
  /** Campaigns with something overdue, due today or upcoming; busiest first. */
  campaigns: CampaignLoad[];
};

const WEEK_MS = 7 * 86_400_000;

export function summarizeOutreach(
  enrollments: HomeEnrollment[],
  touches: QueueTouch[],
  contacts: QueueContact[],
  campaigns: HomeCampaign[],
  userId: string | null | undefined,
  now: Date,
): HomeOutreach {
  const opts = { userId, scope: 'mine' as const, now, window: 'today' as const };
  const counts = queueCounts(enrollments, touches, contacts, opts);
  const campaignName = new Map(campaigns.map(c => [c.id, c.name]));
  const campaignOf = new Map(enrollments.map(e => [e.id, e.campaign_id]));
  const nameOf = (id: string) => campaignName.get(id) || 'Untitled campaign';

  const items: HomeOutreachItem[] = buildQueue(enrollments, touches, contacts, opts).map(item => {
    const campaignId = campaignOf.get(item.enrollmentId) || '';
    return { ...item, campaignId, campaignName: nameOf(campaignId) };
  });

  const load = new Map<string, CampaignLoad>();
  const bucket = (id: string) => {
    let row = load.get(id);
    if (!row) { row = { campaignId: id, campaignName: nameOf(id), overdue: 0, today: 0, upcoming: 0 }; load.set(id, row); }
    return row;
  };
  for (const item of items) {
    const row = bucket(item.campaignId);
    row.today++;
    if (item.overdue) row.overdue++;
  }

  // Upcoming: the next touch of each active, assigned enrollment that lands after today, within a week.
  const { end } = chicagoDayBounds(now);
  const horizon = end.getTime() + WEEK_MS;
  const byEnrollment = new Map<string, QueueTouch[]>();
  for (const t of touches) {
    const list = byEnrollment.get(t.enrollment_id);
    if (list) list.push(t); else byEnrollment.set(t.enrollment_id, [t]);
  }
  let upcoming = 0;
  let activeEnrollments = 0;
  for (const e of enrollments) {
    if (e.status !== 'active' || !userId || e.assigned_user_id !== userId) continue;
    activeEnrollments++;
    const next = nextTouch(byEnrollment.get(e.id) || []);
    if (!next) continue;
    const due = new Date(next.due_at).getTime();
    if (Number.isNaN(due) || due < end.getTime() || due >= horizon) continue;
    upcoming++;
    bucket(e.campaign_id).upcoming++;
  }

  const campaignsOut = [...load.values()].sort((a, b) =>
    b.overdue - a.overdue || b.today - a.today || b.upcoming - a.upcoming || a.campaignName.localeCompare(b.campaignName));

  return { counts, upcoming, activeEnrollments, items, campaigns: campaignsOut };
}
