-- Take the default table rights back off public.user_roles. The default ACLs in
-- schema public grant every table privilege to authenticated on a new table; 0000
-- GRANTed SELECT/INSERT/UPDATE/DELETE and REVOKEd from anon only, so authenticated
-- kept TRUNCATE, REFERENCES, TRIGGER and MAINTAIN on the role table. TRUNCATE is
-- not subject to RLS. Same fix as 0008 applies to the outreach tables; 0008 did
-- not cover user_roles because its grants are managed by 0000, not 0001.
--
-- Verified in production on 30 Nov 2026 before writing this (Postgres 17.6,
-- has_table_privilege / pg_class.relacl):
--   * user_roles relacl: authenticated=arwdDxtm, service_role=arwdDxtm, no anon.
--   * owned by postgres; every grant has grantor postgres.
--   * every edge-function read of user_roles uses the service-role client; the
--     client needs only SELECT/INSERT/UPDATE/DELETE (the set 0000 granted).
-- service_role is left as it is (owner decision).
-- 0008's ALTER DEFAULT PRIVILEGES only affects tables created after it, so it does
-- not reach this table.
-- Re-runnable: REVOKE/GRANT are idempotent.

REVOKE ALL ON TABLE public.user_roles FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON TABLE public.user_roles TO authenticated;

-- Rollback (re-opens the TRUNCATE hole; do not run unless reverting on purpose):
-- GRANT ALL ON TABLE public.user_roles TO authenticated;
