import { describe, it, expect } from 'vitest';
import { summarizeOutreach, type HomeEnrollment } from './outreachHome';
import type { QueueContact, QueueTouch } from './outreachQueue';

const ME = 'user-me';
const OTHER = 'user-other';

function enrollment(id: string, campaign: string, over: Partial<HomeEnrollment> = {}): HomeEnrollment {
  return { id, status: 'active', assigned_user_id: ME, contact_id: `c-${id}`, campaign_id: campaign, ...over };
}
function contact(id: string, company: string): QueueContact {
  return { id, email: `${id}@example.com`, company, first_name: 'Ada', last_name: 'Lovelace' };
}
function touch(enrollmentId: string, n: number, due: string, over: Partial<QueueTouch> = {}): QueueTouch {
  return { id: `${enrollmentId}-t${n}`, enrollment_id: enrollmentId, touch_number: n, status: 'pending', channel: 'email', title: `Touch ${n}`, due_at: due, ...over };
}

// 23 Nov 2026, 09:00 CST. Chicago day runs 06:00Z 23 Nov to 06:00Z 24 Nov.
const NOW = new Date('2026-11-23T15:00:00Z');
const CAMPAIGNS = [{ id: 'k1', name: 'Dental Q4' }, { id: 'k2', name: 'Retail' }];

describe('summarizeOutreach', () => {
  it('is empty for no data', () => {
    const s = summarizeOutreach([], [], [], [], ME, NOW);
    expect(s.items).toEqual([]);
    expect(s.campaigns).toEqual([]);
    expect(s.upcoming).toBe(0);
    expect(s.counts).toMatchObject({ overdue: 0, today: 0, due: 0 });
  });

  it('splits overdue, due later today and upcoming across campaigns', () => {
    const enrollments = [enrollment('a', 'k1'), enrollment('b', 'k1'), enrollment('c', 'k2'), enrollment('d', 'k2')];
    const touches = [
      touch('a', 1, '2026-11-21T15:00:00Z'), // overdue
      touch('b', 1, '2026-11-23T20:00:00Z'), // later today
      touch('c', 1, '2026-11-26T15:00:00Z'), // upcoming (3 days)
      touch('d', 1, '2026-12-10T15:00:00Z'), // beyond a week
    ];
    const contacts = ['a', 'b', 'c', 'd'].map(id => contact(`c-${id}`, `Co ${id}`));
    const s = summarizeOutreach(enrollments, touches, contacts, CAMPAIGNS, ME, NOW);

    expect(s.counts).toMatchObject({ overdue: 1, today: 2, due: 1 });
    expect(s.upcoming).toBe(1);
    expect(s.activeEnrollments).toBe(4);
    expect(s.items.map(i => [i.touchId, i.overdue, i.campaignName])).toEqual([
      ['a-t1', true, 'Dental Q4'],
      ['b-t1', false, 'Dental Q4'],
    ]);
    expect(s.campaigns).toEqual([
      { campaignId: 'k1', campaignName: 'Dental Q4', overdue: 1, today: 2, upcoming: 0 },
      { campaignId: 'k2', campaignName: 'Retail', overdue: 0, today: 0, upcoming: 1 },
    ]);
  });

  it("ignores other reps' and inactive enrollments", () => {
    const enrollments = [
      enrollment('a', 'k1', { assigned_user_id: OTHER }),
      enrollment('b', 'k1', { status: 'paused' }),
      enrollment('c', 'k1', { status: 'replied' }),
    ];
    const touches = [touch('a', 1, '2026-11-21T15:00:00Z'), touch('b', 1, '2026-11-21T15:00:00Z'), touch('c', 1, '2026-11-25T15:00:00Z')];
    const s = summarizeOutreach(enrollments, touches, [], CAMPAIGNS, ME, NOW);
    expect(s.items).toEqual([]);
    expect(s.upcoming).toBe(0);
    expect(s.activeEnrollments).toBe(0);
    expect(s.campaigns).toEqual([]);
  });

  it('shows nothing when there is no signed-in user', () => {
    const s = summarizeOutreach([enrollment('a', 'k1')], [touch('a', 1, '2026-11-21T15:00:00Z')], [], CAMPAIGNS, null, NOW);
    expect(s.items).toEqual([]);
    expect(s.activeEnrollments).toBe(0);
  });

  it('uses only the next pending touch, so a later touch never counts as upcoming twice', () => {
    const touches = [
      touch('a', 1, '2026-11-20T15:00:00Z', { status: 'completed' }),
      touch('a', 2, '2026-11-25T15:00:00Z'),
      touch('a', 3, '2026-11-27T15:00:00Z'),
    ];
    const s = summarizeOutreach([enrollment('a', 'k1')], touches, [], CAMPAIGNS, ME, NOW);
    expect(s.items).toEqual([]);
    expect(s.upcoming).toBe(1);
  });

  it('names a campaign it cannot find rather than dropping the task', () => {
    const s = summarizeOutreach([enrollment('a', 'gone')], [touch('a', 1, '2026-11-23T10:00:00Z')], [], CAMPAIGNS, ME, NOW);
    expect(s.items[0].campaignName).toBe('Untitled campaign');
  });
});
