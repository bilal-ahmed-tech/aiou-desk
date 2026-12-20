-- 0031_audit_hardening.sql
-- Findings from the full audit of the dev database (security and performance advisors).
--
-- Indexes for foreign keys that are looked up or cascaded. The created_by / voided_by columns are
-- left alone on purpose: profiles are switched off, never deleted, and nothing filters by them.
--
-- Not changed on purpose: the 29 "signed-in users can execute SECURITY DEFINER function" notices are
-- the app's own API (each function checks the caller's role inside); the four tables with row
-- security and no policy (app_migrations, owner_recovery_codes, receipt_counter, recovery_attempts)
-- are only touched by those functions, so no policy means no direct access, which is the intent.

begin;

create index if not exists audit_log_actor_idx on public.audit_log (actor_id);
create index if not exists enrolment_drafts_student_idx on public.enrolment_drafts (student_id);
create index if not exists ledger_entries_category_idx on public.ledger_entries (category_id, kind);
create index if not exists student_education_document_idx on public.student_education (document_id);

insert into public.app_migrations (version) values ('0031_audit_hardening');

commit;
