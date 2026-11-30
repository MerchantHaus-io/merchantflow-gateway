-- A call logged with outcome "Meeting booked" but no reply text left the
-- cadence active: outreach_finish_enrollment() only stopped on
-- replied/positive/maybe/not_interested or a non-empty reply_word_for_word.
-- The client already treats meeting_booked as a reply (REPLY_OUTCOMES and
-- canCreateDeal in src/), so the trigger now does too.
--
-- `connected` is deliberately NOT added: a connected call is not a reply
-- (user decision).
--
-- Numbered 0010: 0008 (table grants) and 0009 (apply pending 0008) landed first.
--
-- Body is copied verbatim from 0002_outreach_stop_after_assignment_changes.sql
-- lines 22-32; the only change is 'meeting_booked' in the outcome IN list.
-- CREATE OR REPLACE keeps the existing ACL, so the 0001 revoke stands.
--
-- Rollback: re-run 0002_outreach_stop_after_assignment_changes.sql lines 22-32.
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
