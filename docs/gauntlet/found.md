# Found while building — not fixed

`gauntlet-builder` writes here instead of fixing things outside its item. That
rule is what keeps a one-item session from turning into a forty-file diff.

Triage this file at the start of each phase: promote anything real into that
phase's brief, delete anything that turned out to be nothing.

Format:

```
## <date> — <phase/item that found it>
**What:** one line
**Where:** file:line
**Why not fixed:** outside the item
**Severity:** blocker | real | cosmetic | unsure
```

---

## 10 Aug 2026 — found during the gate sweep

**What:** `backup_runs` is firing roughly every 50 seconds — **38 runs in the
last hour**, all `success`. A backup cadence of ~70/hour is not a schedule
anyone chose; it looks like a runaway or misconfigured trigger. Phase 0's gate
(`status='success'` within 2 hours) passes, and would keep passing whatever the
cadence, so the gate cannot see this.
**Where:** `backup_runs`, whatever schedules `backup-snapshot-to-drive`
**Why not fixed:** outside the sweep, and the cost/impact depends on what a
"run" actually does — a full Drive snapshot every 50s is very different from a
heartbeat row
**Severity:** unsure — but worth ten minutes, since it may be burning quota

---

## 10 Aug 2026 — found while answering the 2A-function decisions

**What:** Opportunity assignment notifications have never fired. Both
`notify_opportunity_assignment` and `send_stage_change_email_notification`
resolve the assignee with `SELECT … FROM profiles WHERE email = NEW.assigned_to`,
but `opportunities.assigned_to` holds **display names** (`Darryn`,
`Yaseen Sheik`, `Jamie`, …), not emails. Measured: **90** opportunities have
`assigned_to` set and **0** match any `profiles.email`. So `assigned_user_id`
is always null, and both the `notifications` row and the system DM are skipped.
`post_system_chat_message` sits outside that guard and still posts, which is
probably why it has gone unnoticed — assignments *look* like they announce.
**Where:** `notify_opportunity_assignment`, `send_stage_change_email_notification`
**Why not fixed:** pre-existing, and the fix is a judgement call — either
backfill 90 rows to emails (and change every writer) or change the triggers to
resolve on `full_name`. Both are their own session, and the second still breaks
on duplicate or changed names.
**Severity:** real

**What:** `scoping_submissions.assigned_to` carries a column COMMENT asserting
that `opportunities.assigned_to` and `tasks.assignee` are "TEXT holding an
email". That is wrong (see above) and it is in the live database, so it will
mislead anyone who inspects the schema.
**Where:** `COMMENT ON COLUMN public.scoping_submissions.assigned_to`, set by
`supabase/migrations/20260809180000_scoping_submission_links.sql`
**Why not fixed:** the migration is applied; correcting it needs a follow-up
comment-only migration, and CLAUDE.md keeps migrations in their own session
**Severity:** cosmetic — but actively misleading, so worth a one-line migration

**What:** `opportunities.service_type` holds three values, not two —
`processing` (77), `gateway_only` (14), `gateway` (2). The last two look like
the same concept spelled two ways. Phase 2's brief described the target as a
"two-value enum"; it is plain `text` with no constraint.
**Where:** `public.opportunities.service_type`
**Why not fixed:** deciding whether `gateway` is a typo for `gateway_only` or a
distinct offering is a product call, and collapsing it touches 2 live rows
**Severity:** unsure

---

## Seeded from the audit work already merged

These were found during Audits 1 and 2 and deliberately left. They are here so
they are not rediscovered from scratch every phase.

**Decisions, not bugs — these need an answer before they can be built:**

- **D1** `/apply` vs `/merchant-apply` — what distinguishes them? One gets
  deleted in Phase 1B and the loser's route redirects to the survivor.
- **D2** Is the office chat actually used, or is real coordination happening
  in WhatsApp/Slack? Decides whether ~10 components go.
- **D5** Who are the real admins? Seeds `user_roles` in Phase 3A.
- **D6** Is the Capacitor app distributed to anyone? Decides whether the
  remaining Phase 5B items matter.
- **D8** How many themes does the team actually use? The plan proposes 14 → 2.
  Note that #128 has since made all fourteen theme-aware, so cutting to two is
  now a smaller job than it was — but also a less urgent one.

**Carried over from Audit 2, deliberately not done:**

**What:** `ResponsiveDialog` wrapper — `Dialog` on desktop, `Drawer` on mobile
**Where:** every modal in the app
**Why not fixed:** design decision, and a refactor across every modal
**Severity:** real

**What:** Row actions via action sheet instead of inline selects on mobile
**Where:** `src/pages/Opportunities.tsx` and sibling list pages
**Why not fixed:** design decision (#162)
**Severity:** real

**What:** Bottom-area collision — tab bar, dock, tri-tab dock, action items
and chat can all occupy the bottom of a phone screen at once
**Where:** `src/components/AppShell.tsx`
**Why not fixed:** product decision, same call as Audit 1 #58 (#165)
**Severity:** real

**What:** Deep-link handling for push notifications
**Where:** needs `@capacitor/app`, Android intent filters, iOS associated
domains
**Why not fixed:** config lives outside this repo (#152)
**Severity:** real

**What:** Double safe-area inset in the native build — `overlaysWebView: false`
plus `viewport-fit=cover` plus `paddingTop: env(safe-area-inset-top)`
**Where:** `capacitor.config.ts` + `src/components/MegaMenuHeader.tsx`
**Why not fixed:** needs a device build to confirm (#151)
**Severity:** unsure

**What:** Table virtualisation on `/opportunities`
**Where:** `src/pages/Opportunities.tsx`
**Why not fixed:** larger than its audit line implies (#63) — belongs in 6B
**Severity:** real

**What:** Command palette searches pages only, not records
**Where:** `src/components/CommandPalette.tsx`
**Why not fixed:** larger than its audit line implies (#157)
**Severity:** real

**What:** `/scoping-disclosures` cannot be scrolled — the page renders 2611px
of content inside `min-h-screen` with no scroll container, and the global
`html, body, #root { height: 100%; overflow: hidden }` in `src/index.css:1203`
means nothing above it scrolls either. Verified in Chromium at 360x740:
`scrollHeight` 2611, `clientHeight` 2611, `documentElement.scrollTop` stays 0
after being set. Everything past the first viewport is unreachable. The other
public forms dodge this by using their own `overflow-y-auto` container.
**Where:** `src/pages/ScopingDisclosures.tsx:13`
**Why not fixed:** owned by another builder (2B), out of scope for 2D-5
**Severity:** real

**What:** The same `fixed inset-0 z-50` overlay + solid-emerald filled-field
treatment that 2D-5 removed from `/scoping` is still present, verbatim, on
`/merchant-apply` (and the overlay alone on `/contact` and `/scope`).
**Where:** `src/pages/MerchantApply.tsx:676,717,734`, `src/pages/Contact.tsx:90`,
`src/pages/QuickScope.tsx:191`
**Why not fixed:** explicitly out of scope for 2D-5 (Scoping.tsx only)
**Severity:** real

## 24 Nov 2026 — outreach suppressions (drizzle 0006)

**Outreach tables fixed by drizzle 0008 (PR #148), live in production — checked 30 Nov
2026: TRUNCATE is false for anon and authenticated. `user_roles` is fixed by 0012,
pending apply.** After deploy, confirm
`has_table_privilege('authenticated','public.user_roles','TRUNCATE')` (and
`MAINTAIN`) is false.
**What:** `anon` and `authenticated` hold TRUNCATE (and the rest of the default
table rights) on `public.outreach_enrollments` in production via the default
ACLs in `public`. 0001 only GRANTs SELECT/INSERT/UPDATE/DELETE and never
REVOKEs, so the defaults stand. TRUNCATE is not subject to RLS, so any
signed-in user (and anon) can wipe every tenant's enrolments. `outreach_touches`
was created the same way in 0001 and is likely in the same state (not checked).
**Where:** `drizzle/migrations/0001_outreach_twelve_touch_foundation.sql` (outreach_enrollments / outreach_touches grants)
**Why not fixed:** outside the 0006 item; needs its own migration (REVOKE ALL then re-GRANT)
**Severity:** real

## 30 Nov 2026 — inbound opt-out item

**What:** The CLAUDE.md baselines table is stale. Measured on this branch with
the inbound opt-out change stashed: `npx vitest run` = 503 passing / 36 files
(table says 413 / 33), `npm run lint` = 0 errors / 314 warnings (table says 323).
Both moved on commits before this item; the item itself adds 32 tests (all in
`src/lib/outreachSuppression.test.ts`) and 0 warnings.
**Where:** `CLAUDE.md` -> "Baselines" table
**Why not fixed:** edge-function-only session; re-dating CLAUDE.md is not this item
**Severity:** cosmetic (but it will make a critic misread a regression)

**What:** `resend-outreach-webhook` and `quo-webhook` fail OPEN when their
secret is unset (`webhook-verify.ts` returns ok with reason "unconfigured"), and
`support-inbound-email`'s own SUPPORT_INBOUND_SECRET check does the same. The new `outreach-inbound-optout` fails
closed by checking the env var itself first; the shared helper was left alone.
**Where:** `supabase/functions/_shared/webhook-verify.ts`
**Why not fixed:** changing the shared helper would alter other live endpoints
**Severity:** real if any of those secrets is unset in production

**OPEN — schedule `outreach-optout-sweep`.** The function exists but nothing
calls it. Scheduling needs a pg_cron job that sends `x-cron-secret` (CRON_SECRET
or a row in `internal_cron_tokens`), which is a migration — so it has to happen
in a migration-only session, never alongside these edge-function changes.
**Where:** new migration; `supabase/functions/outreach-optout-sweep/index.ts`
**Severity:** real (until scheduled, cadence and mailbox opt-outs are not swept)

**OPEN — does sales@ reach Resend at all?** Unverified whether
sales@merchanthaus.io's MX routes to Resend inbound. It looks like a Google
Group, in which case `outreach-inbound-optout` never fires for sales@ replies
and the sweep's Gmail mailbox pass (a connected member of the group) is the only
live path. Needs a human to check DNS / Google Workspace group settings.
**Where:** ops / DNS; `supabase/functions/outreach-inbound-optout/index.ts`
**Severity:** real

**Known limit — sweep pagination.** The mailbox pass reads at most 50 messages
per token per run and the cadence pass at most 200 enrolments (10 messages
each); there is no `pageToken` follow-up, so a backlog beyond that waits for
later runs or is missed once it ages out of the window.
**Where:** `supabase/functions/outreach-optout-sweep/index.ts`
**Severity:** minor at current volume

**Known limit — spoofed senders.** A forged From (or group Reply-To) saying
"unsubscribe" suppresses that address. Same exposure as the existing reply
detection; the failure direction is "stop mailing", not "mail someone".
**Where:** `outreach-inbound-optout`, `outreach-optout-sweep`

**Resolution:** the 30 Nov production check confirmed `outreach_touches` was in
the same state, and the sweep also found `authenticated` holding TRUNCATE on
`public.user_roles` (0000 REVOKEd from anon only); 0012 resets it.

## 30 Nov 2026 — default table rights across `public` (found during drizzle 0012)

**What:** The 0008/0012 sweep only covered drizzle-managed tables. A read-only
production count on 30 Nov 2026 found that `authenticated` holds TRUNCATE on
**89 of 91** tables in `public`, and `anon` holds it on 87. The cause is the same:
the schema's default ACLs grant ALL on new tables, and the Lovable/Supabase
migrations never REVOKE. TRUNCATE ignores RLS, so any signed-in user can empty
almost any table. 0008 (PR #148) removes TRUNCATE/REFERENCES/TRIGGER/MAINTAIN from the `postgres`
default ACL for tables created after it. Existing tables keep their rights, anon
still gets SELECT/INSERT/UPDATE/DELETE on new tables, and `supabase_admin`'s
defaults are untouched.
**Where:** `supabase/migrations/` (every CREATE TABLE in `public`); default ACLs on schema `public`
**Why not fixed:** this is outside the drizzle 0008/0012 items, and it needs its own
migration that is checked table by table against each table's policies
**Severity:** real

## 30 Nov 2026 — follow-ups from drizzle 0012/0013 review

**What:** 0008 and 0012 leave the default-ACL `sandbox_exec_cuqjaddtmkotgvfsgcol=ar` and
`sandbox_exec=ar` (SELECT, INSERT) entries on `outreach_enrollments`,
`outreach_touches`, `user_roles` and the other 0008 tables, which includes INSERT on the role table.
These roles appear on most tables in `public`.
**Where:** default ACLs on schema `public`
**Why not fixed:** it is not known what uses these roles, so revoking them needs an owner answer
**Severity:** unclear

**What:** a race in the bulk sender. `send-outreach-emails` checks suppressions
and then writes `status:"sent"` filtered only by id. If a suppression lands in
between, drizzle 0013 opts the contact out and that write sets it back to `sent`.
**Where:** `supabase/functions/send-outreach-emails/index.ts:143-151`
**Why not fixed:** client/edge change; this was a migration-only session. Fix: add `.neq("status","opted_out")` to that update
**Severity:** minor

**What:** `outreach_validate_enrollment` does not block moving an enrolment from a
terminal status (cancelled/replied/not_interested/completed) back to `active`.
The revived enrolment has only cancelled touches, so it produces nothing, but it
shows as live and is not stopped when its contact later becomes `sent`.
**Where:** `drizzle/migrations/0002_outreach_stop_after_assignment_changes.sql` (outreach_validate_enrollment)
**Why not fixed:** outside the 0012/0013 items
**Severity:** minor
