import type { Tables } from '@/integrations/supabase/types';
import { sequenceMetrics } from '@/lib/outreachAnalytics';
import { ctDate, nextTouch } from '@/lib/outreachCadence';
import { outcomeLabel } from '@/lib/outreachActivity';

type Contact = Tables<'outreach_contacts'>;
type Enrollment = Tables<'outreach_enrollments'>;
type Touch = Tables<'outreach_touches'>;

/** Quotes a CSV cell and neutralises spreadsheet formulas (=, +, -, @). */
export function csvCell(v: unknown): string {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const row = (cells: unknown[]) => cells.map(csvCell).join(',');

/** On-demand progress report for one sequence: totals, per-step results, then one line per enrolled contact. */
export function buildProgressReport(opts: { name: string; enrollments: Enrollment[]; touches: Touch[]; contacts: Contact[]; assigneeName?: (e: Enrollment) => string; now?: Date }): string {
  const now = opts.now ?? new Date();
  const m = sequenceMetrics(opts.enrollments, opts.touches, now, opts.contacts);
  const pct = (r: number) => `${Math.round(r * 100)}%`;
  const lines: string[] = [
    row(['Sequence progress report', opts.name]),
    row(['Generated', ctDate(now.toISOString())]),
    '',
    row(['Enrolled', 'Active', 'Paused', 'Finished', 'Stopped', 'Replied', 'Reply rate', 'Positive/maybe', 'Not interested', 'Meetings booked', 'Overdue tasks']),
    row([m.enrolled, m.active, m.paused, m.finished, m.stopped, m.replied, pct(m.replyRate), m.positiveOrMaybe, m.notInterested, m.meetingsBooked, m.overdueTasks]),
    '',
    row(['Step', 'Day', 'Channel', 'Title', 'Completed', 'Skipped', 'Pending', 'Completion', 'Replies']),
    ...m.steps.map(s => row([s.touchNumber, s.workingDay ?? '', s.channel ?? '', s.title ?? '', s.completed, s.skipped, s.pending, pct(s.completionRate), s.repliesAfterThisStep])),
    '',
    row(['Company', 'First name', 'Last name', 'Email', 'Assigned to', 'Status', 'Steps done', 'Completed', 'Skipped', 'Next touch', 'Next due (CT)', 'Overdue', 'Last activity (CT)', 'Last outcome', 'Replied (CT)']),
  ];
  for (const e of opts.enrollments) {
    const c = opts.contacts.find(x => x.id === e.contact_id);
    const steps = opts.touches.filter(t => t.enrollment_id === e.id);
    const completed = steps.filter(t => t.status === 'completed').length;
    const skipped = steps.filter(t => t.status === 'skipped').length;
    const next = e.status === 'active' ? nextTouch(steps) : undefined;
    const last = steps.filter(t => t.completed_at).sort((a, b) => (b.completed_at || '').localeCompare(a.completed_at || ''))[0];
    const status = c?.status === 'disqualified' ? 'Disqualified' : e.status.replace(/_/g, ' ');
    lines.push(row([
      c?.company ?? '', c?.first_name ?? '', c?.last_name ?? '', c?.email ?? '',
      opts.assigneeName?.(e) || e.assigned_email || '', status,
      `${completed + skipped}/12`, completed, skipped,
      next ? `${next.touch_number}/12 ${next.channel}` : '',
      next ? ctDate(next.due_at) : '',
      next && new Date(next.due_at) <= now ? 'Yes' : '',
      last?.completed_at ? ctDate(last.completed_at) : '',
      outcomeLabel(last?.outcome) ?? '',
      c?.replied_at ? ctDate(c.replied_at) : '',
    ]));
  }
  return '\uFEFF' + lines.join('\r\n');
}
