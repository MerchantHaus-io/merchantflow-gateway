// Lead Intake -> 12-touch sequence bridge. A warm lead gets the rep's one-off
// first email from Lead Intake; if they go quiet, this enrols them in an
// outreach sequence so the cold follow-up runs from the sequence system.
// Enrolment goes through the same `outreach-execute` "enroll" action the
// sequence workspace uses, so assignee, tenant and opt-out checks all apply.

import type { LeadForm } from "./leadIntake";
import { publicHttps } from "../../supabase/functions/_shared/outreach-policy";

export const SEQUENCE_TIMEZONES = ["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles"] as const;

/** Cape Town calendar date, the zone the cadence schedules in. */
export function capeTownToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/**
 * Default sequence start: `workingDays` weekdays after `today` (YYYY-MM-DD), so the
 * sequence's own day-1 email does not land on top of the intro email just sent.
 * Holidays are handled by the cadence scheduler itself.
 */
export function defaultSequenceStart(today: string, workingDays = 5): string {
  const d = new Date(`${today}T12:00:00Z`);
  let added = 0;
  while (added < workingDays) {
    d.setUTCDate(d.getUTCDate() + 1);
    const day = d.getUTCDay();
    if (day !== 0 && day !== 6) added++;
  }
  return d.toISOString().slice(0, 10);
}

/** outreach-execute only accepts a public https website; anything else is omitted. */
export function sequenceWebsite(raw: string): string | undefined {
  const value = raw.trim();
  if (!value) return undefined;
  const withScheme = /^https?:\/\//i.test(value) ? value.replace(/^http:\/\//i, "https://") : `https://${value}`;
  // Same check outreach-execute applies, so a website it would reject is omitted
  // instead of failing the whole enrolment.
  return publicHttps(withScheme) ?? undefined;
}

export interface EnrolLeadInput {
  campaignId: string;
  assignedUserId: string;
  startOn: string;
  timezone: string;
  form: Pick<LeadForm, "email" | "first_name" | "last_name" | "company" | "phone" | "website">;
  opportunityId: string;
  /** True when Lead Intake actually sent the intro email; the sequence then skips its own intro (touches 2 and 5). */
  introSent?: boolean;
}

export interface EnrolLeadDeps {
  /** Calls the outreach-execute edge function and returns its JSON (throws on error). */
  execute: (body: Record<string, unknown>) => Promise<{ enrollment_id?: string; existing?: boolean }>;
  /** Links the enrolment's outreach contact to the lead's opportunity (never repoints an existing link). Returns the enrolment status. */
  linkOpportunity: (enrollmentId: string, opportunityId: string) => Promise<string>;
  /** Flags the sequence's intro touches so they are skipped automatically when they come up. */
  flagIntroTouches: (enrollmentId: string) => Promise<void>;
}

export function enrolPayload(input: EnrolLeadInput): Record<string, unknown> {
  const website = sequenceWebsite(input.form.website);
  return {
    action: "enroll",
    campaign_id: input.campaignId,
    assigned_user_id: input.assignedUserId,
    start_on: input.startOn,
    timezone: input.timezone,
    ...(website ? { website } : {}),
    contact: {
      email: input.form.email.trim().toLowerCase(),
      first_name: input.form.first_name.trim().slice(0, 100),
      last_name: input.form.last_name.trim().slice(0, 100),
      company: input.form.company.trim().slice(0, 200),
      phone: input.form.phone.trim().slice(0, 40),
    },
  };
}

/**
 * Enrols the lead and links it to the lead's deal, so sequence activity is logged
 * on the deal and the sequence shows "Open deal" instead of "Create deal".
 */
export async function enrolLeadInSequence(deps: EnrolLeadDeps, input: EnrolLeadInput): Promise<{ enrollmentId: string; alreadyEnrolled: boolean; status: string; introSkipFailed?: string }> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.startOn)) throw new Error("Choose a sequence start date");
  const result = await deps.execute(enrolPayload(input));
  if (!result?.enrollment_id) throw new Error("The sequence did not confirm the enrolment");
  const status = await deps.linkOpportunity(result.enrollment_id, input.opportunityId);
  // Only a fresh enrolment: never rewrite touches of a sequence already under way. The
  // enrolment itself has succeeded at this point, so a flag failure is reported, not thrown
  // (re-enrolling would return "existing" and never flag, letting a second intro go out).
  let introSkipFailed: string | undefined;
  if (input.introSent && !result.existing) {
    try { await deps.flagIntroTouches(result.enrollment_id); }
    catch (e) { introSkipFailed = e instanceof Error ? e.message : "unknown error"; }
  }
  return { enrollmentId: result.enrollment_id, alreadyEnrolled: !!result.existing, status, ...(introSkipFailed ? { introSkipFailed } : {}) };
}
