-- 0024_enrolment_drafts.sql
-- Unfinished enrolment forms, kept on the server instead of in the browser. Each draft belongs to
-- one signed-in person and nobody else can see it, not even the owner. A draft never holds
-- passwords, photos or files: those stay in the page until the enrolment is saved.

begin;

create table public.enrolment_drafts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Set when the form is a new programme for a student who is already saved.
  student_id uuid references public.students (id) on delete cascade,
  title text not null default '' check (char_length(title) <= 120),
  step smallint not null default 0 check (step between 0 and 3),
  data jsonb not null,
  -- Goes up on every save. A save that quotes an old version is refused, so two tabs cannot
  -- silently overwrite each other.
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 days'),
  constraint enrolment_drafts_data_is_object check (jsonb_typeof(data) = 'object'),
  constraint enrolment_drafts_data_size check (pg_column_size(data) <= 30000),
  -- Defence in depth: whatever the app sends, these can never be stored.
  constraint enrolment_drafts_no_secrets check
    (not (data ?| array['lmsPassword', 'cmsPassword', 'firstPaymentProof', 'studentPhoto']))
);
create index enrolment_drafts_owner_idx on public.enrolment_drafts (owner_id, updated_at desc);

create function private.enrolment_drafts_before_insert() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if (select count(*) from public.enrolment_drafts d
        where d.owner_id = new.owner_id and d.expires_at > now()) >= 20 then
    raise exception 'You already have 20 drafts. Delete one first.' using errcode = 'P0001';
  end if;
  return new;
end $$;

create function private.enrolment_drafts_before_update() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  -- A draft cannot change hands or attach to another student.
  new.owner_id := old.owner_id;
  new.student_id := old.student_id;
  new.created_at := old.created_at;
  new.version := old.version + 1;
  new.updated_at := now();
  new.expires_at := now() + interval '30 days';
  return new;
end $$;

create trigger enrolment_drafts_cap before insert on public.enrolment_drafts
  for each row execute function private.enrolment_drafts_before_insert();
create trigger enrolment_drafts_bump before update on public.enrolment_drafts
  for each row execute function private.enrolment_drafts_before_update();

alter table public.enrolment_drafts enable row level security;
revoke all on table public.enrolment_drafts from anon, authenticated;
grant select, insert, update, delete on table public.enrolment_drafts to authenticated;

-- Each person sees and changes only their own drafts, and only while they are active staff.
create policy enrolment_drafts_select on public.enrolment_drafts
  for select to authenticated
  using (owner_id = (select auth.uid()) and (select private.is_staff()));
create policy enrolment_drafts_insert on public.enrolment_drafts
  for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select private.is_staff()));
create policy enrolment_drafts_update on public.enrolment_drafts
  for update to authenticated
  using (owner_id = (select auth.uid()) and (select private.is_staff()))
  with check (owner_id = (select auth.uid()) and (select private.is_staff()));
create policy enrolment_drafts_delete on public.enrolment_drafts
  for delete to authenticated
  using (owner_id = (select auth.uid()) and (select private.is_staff()));

insert into public.app_migrations (version) values ('0024_enrolment_drafts');

commit;
