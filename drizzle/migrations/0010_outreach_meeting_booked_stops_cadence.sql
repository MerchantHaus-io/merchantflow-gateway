-- A call or LinkedIn touch logged as "Meeting booked" now stops the 12-touch cadence,
-- exactly as a positive reply does: the contact becomes 'replied', and the existing
-- outreach_contact_stop trigger sets the enrolment to 'replied' and cancels the pending
-- touches. Before this, meeting_booked (with no reply text) left the cadence active, so
-- the rep kept getting reminders and later emails could still send. The client already
-- treats it as a reply (src/lib/outreachAnalytics.ts REPLY_OUTCOMES, outreachConvert.ts
-- canCreateDeal).
--
-- Verified in production on 30 Nov 2026 (read-only) before writing this:
--   * live outreach_finish_enrollment() prosrc md5 d3afe245... equals the 0002 body, which
--     is reproduced below verbatim except for 'meeting_booked' in the stop list.
--   * 129 enrolments, all active; re-checked 15:10 UTC: 1 completed touch, none with
--     meeting_booked, so no live cadence holds one: nothing to backfill.
--   * Numbered 0010: main's 0009 is Lovable's no-op 0009_apply_pending_0008.
-- 'connected' deliberately still does not stop the cadence.
-- CREATE OR REPLACE keeps the existing grants (REVOKEd from PUBLIC/anon/authenticated in 0001).

CREATE OR REPLACE FUNCTION public.outreach_finish_enrollment()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
IF NEW.status='completed' AND OLD.status IS DISTINCT FROM NEW.status AND (NEW.outcome IN ('replied','positive','maybe','not_interested','meeting_booked') OR nullif(trim(NEW.reply_word_for_word),'') IS NOT NULL) THEN
UPDATE public.outreach_contacts c SET status=CASE WHEN NEW.outcome='not_interested' THEN 'opted_out' ELSE 'replied' END, replied_at=CASE WHEN NEW.outcome='not_interested' THEN c.replied_at ELSE now() END,reply_snippet=coalesce(NEW.reply_word_for_word,c.reply_snippet)
FROM public.outreach_enrollments e WHERE e.id=NEW.enrollment_id AND c.id=e.contact_id AND c.tenant_id=NEW.tenant_id;
ELSIF NEW.status IN ('completed','skipped') AND NOT EXISTS(SELECT 1 FROM public.outreach_touches WHERE enrollment_id=NEW.enrollment_id AND status NOT IN ('completed','skipped')) THEN
UPDATE public.outreach_enrollments SET status='completed' WHERE id=NEW.enrollment_id AND tenant_id=NEW.tenant_id AND status='active';
END IF; RETURN NEW;
END;
$$;
