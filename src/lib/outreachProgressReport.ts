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

export type ReportTable = { name: string; headers: string[]; rows: (string | number)[][] };

/** On-demand progress report for one sequence: totals, per-step results, and one row per enrolled contact. */
export function buildProgressTables(opts: { enrollments: Enrollment[]; touches: Touch[]; contacts: Contact[]; assigneeName?: (e: Enrollment) => string; now?: Date }): ReportTable[] {
  const now = opts.now ?? new Date();
  const m = sequenceMetrics(opts.enrollments, opts.touches, now, opts.contacts);
  const pct = (r: number) => `${Math.round(r * 100)}%`;
  const contacts: ReportTable = { name: 'Contacts', headers: ['Company', 'First name', 'Last name', 'Email', 'Assigned to', 'Status', 'Steps done', 'Completed', 'Skipped', 'Next touch', 'Next due (CT)', 'Overdue', 'Last activity (CT)', 'Last outcome', 'Replied (CT)'], rows: [] };
  for (const e of opts.enrollments) {
    const c = opts.contacts.find(x => x.id === e.contact_id);
    const steps = opts.touches.filter(t => t.enrollment_id === e.id);
    const completed = steps.filter(t => t.status === 'completed').length;
    const skipped = steps.filter(t => t.status === 'skipped').length;
    const next = e.status === 'active' ? nextTouch(steps) : undefined;
    const last = steps.filter(t => t.completed_at).sort((a, b) => (b.completed_at || '').localeCompare(a.completed_at || ''))[0];
    contacts.rows.push([
      c?.company ?? '', c?.first_name ?? '', c?.last_name ?? '', c?.email ?? '',
      opts.assigneeName?.(e) || e.assigned_email || '', c?.status === 'disqualified' ? 'Disqualified' : e.status.replace(/_/g, ' '),
      `${completed + skipped}/12`, completed, skipped,
      next ? `${next.touch_number}/12 ${next.channel}` : '', next ? ctDate(next.due_at) : '',
      next ? (new Date(next.due_at) <= now ? 'Yes' : 'No') : '',
      last?.completed_at ? ctDate(last.completed_at) : '', outcomeLabel(last?.outcome) ?? '', c?.replied_at ? ctDate(c.replied_at) : '',
    ]);
  }
  return [
    contacts,
    { name: 'Steps', headers: ['Step', 'Day', 'Channel', 'Title', 'Completed', 'Skipped', 'Pending', 'Completion', 'Replies'], rows: m.steps.map(s => [s.touchNumber, s.workingDay ?? '', s.channel ?? '', s.title ?? '', s.completed, s.skipped, s.pending, pct(s.completionRate), s.repliesAfterThisStep]) },
    { name: 'Summary', headers: ['Generated (CT)', 'Enrolled', 'Active', 'Paused', 'Finished', 'Stopped', 'Replied', 'Reply rate', 'Positive/maybe', 'Not interested', 'Meetings booked', 'Overdue tasks'], rows: [[ctDate(now.toISOString()), m.enrolled, m.active, m.paused, m.finished, m.stopped, m.replied, pct(m.replyRate), m.positiveOrMaybe, m.notInterested, m.meetingsBooked, m.overdueTasks]] },
  ];
}

/** Excel workbook, one sheet per table, with a filter dropdown on every column header. */
export async function buildProgressWorkbook(tables: ReportTable[]): Promise<Blob> {
  const { default: ExcelJS } = await import('exceljs');
  const wb = new ExcelJS.Workbook();
  for (const t of tables) {
    const ws = wb.addWorksheet(t.name, { views: [{ state: 'frozen', ySplit: 1 }] });
    ws.addRow(t.headers).font = { bold: true };
    t.rows.forEach(r => ws.addRow(r.map(v => (typeof v === 'string' ? csvCell(v).replace(/^"|"$/g, '').replace(/""/g, '"') : v))));
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: Math.max(1, t.rows.length + 1), column: t.headers.length } };
    ws.columns.forEach((col, i) => { col.width = Math.min(40, Math.max(10, t.headers[i].length + 2, ...t.rows.map(r => String(r[i] ?? '').length + 1))); });
  }
  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
