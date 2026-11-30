-- A suppression stops live cadences for that address. 0006 blocks new enrolments of
-- a suppressed address, and the edge functions refuse to email one, but a cadence
-- already running in another campaign kept producing call and LinkedIn touches and
-- outreach_notify_due reminders. This marks every same-tenant contact with the
-- address opted_out; the existing outreach_contact_stop trigger (BEFORE UPDATE OF
-- status -> outreach_contact_reply_stop) then moves their active/paused enrolments
-- to not_interested, and outreach_enrollment_stop cancels their pending touches.
-- The contact UPDATE fires 0006's outreach_contact_suppress_update, whose INSERT ...
-- ON CONFLICT (tenant_id,lower(email)) DO NOTHING is a no-op because the row being
-- inserted already exists, so there is no recursion.
--
-- Verified on 30 Nov 2026 before writing this (against the migration sources and
-- a local Postgres replay, not re-queried in production):
--   * outreach_contact_reply_stop (0001) raises only when NEW.status is 'pending'
--     or 'sent', so a transition to 'opted_out' from any status cannot raise there.
--   * outreach_contacts.tenant_id exists (supabase 20260911222317); 0006 recorded
--     in production that status has no CHECK constraint; 0006 stores suppressions
--     as lower(btrim(email)).
--   * default ACLs in schema public grant EXECUTE on new functions to anon and
--     authenticated (production, per 0006), so the trigger function is REVOKEd.
--   * sent, converted, replied and bounced contacts are left as they are. None can
--     hold a live enrolment with pending touches (initialize sets the contact to cadence_active, and
--     outreach_contact_reply_stop stops enrolments on replied/converted/bounced and
--     raises on pending/sent with a live one), and send-outreach-emails counts all
--     four toward sent_count, so overwriting them would lower campaign stats.
--   * no backfill: production had 0 suppressions on 30 Nov 2026, so no existing
--     suppression has a live cadence to stop.
-- Re-runnable: CREATE OR REPLACE FUNCTION and DROP TRIGGER IF EXISTS. Independent of
-- 0008-0012; numbered after them only to keep the chain linear.

CREATE OR REPLACE FUNCTION public.outreach_suppression_opt_out_contacts()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
UPDATE public.outreach_contacts SET status='opted_out' WHERE tenant_id=NEW.tenant_id AND lower(btrim(email))=NEW.email AND status NOT IN ('opted_out','sent','converted','replied','bounced');
RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS outreach_suppression_opt_out_contacts ON public.outreach_suppressions;
CREATE TRIGGER outreach_suppression_opt_out_contacts AFTER INSERT ON public.outreach_suppressions FOR EACH ROW EXECUTE FUNCTION public.outreach_suppression_opt_out_contacts();
REVOKE ALL ON FUNCTION public.outreach_suppression_opt_out_contacts() FROM PUBLIC,anon,authenticated;

-- Rollback (contacts already marked opted_out stay so):
-- DROP TRIGGER IF EXISTS outreach_suppression_opt_out_contacts ON public.outreach_suppressions;
-- DROP FUNCTION IF EXISTS public.outreach_suppression_opt_out_contacts();
