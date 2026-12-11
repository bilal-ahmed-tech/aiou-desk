-- AIOU Desk, migration 0016: only the owner may change a student's CNIC
--
-- A CNIC identifies the student, so a wrong one is corrected by the owner only.
-- The rule lives in the database, so it holds even if a page or a request
-- tries to skip the check. The change is written to the audit log by the
-- existing students_audit trigger. SQL editor and server code (no signed-in
-- user) pass through, as with the other guards.

begin;

create or replace function private.guard_student_cnic()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.cnic is distinct from old.cnic
     and (select auth.uid()) is not null
     and not private.is_owner() then
    raise exception 'Only the owner can change a CNIC.' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger students_d_guard_cnic before update on public.students
  for each row execute function private.guard_student_cnic();

insert into public.app_migrations (version) values ('0016_student_cnic_owner');

commit;
