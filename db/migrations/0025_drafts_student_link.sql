-- 0025_drafts_student_link.sql
-- A draft can switch to another saved student while it is being filled in, so its link to a
-- student must be allowed to change. The owner, creation date and version rules stay as they were.

begin;

create or replace function private.enrolment_drafts_before_update() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  new.owner_id := old.owner_id;
  new.created_at := old.created_at;
  new.version := old.version + 1;
  new.updated_at := now();
  new.expires_at := now() + interval '30 days';
  return new;
end $$;

insert into public.app_migrations (version) values ('0025_drafts_student_link');

commit;
