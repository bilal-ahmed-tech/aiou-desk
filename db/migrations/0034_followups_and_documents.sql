-- 0034: follow-up notes and removing a wrong document.
--   * a follow-up is a short note on an admission with an optional due date
--     ("called, will pay on Friday"); it can be marked done but never deleted
--   * a document that was uploaded by mistake can be removed from the lists;
--     the record and the file stay (records are never deleted)
--   * the dashboard shows follow-ups that are due

begin;

create table public.follow_ups (
  id uuid primary key default gen_random_uuid(),
  admission_id uuid not null references public.admissions (id) on delete restrict,
  note text not null check (char_length(note) between 1 and 500),
  due_on date,
  done_at timestamptz,
  done_by uuid references auth.users (id) on delete set null,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index follow_ups_admission_idx on public.follow_ups (admission_id, created_at desc);
create index follow_ups_open_idx on public.follow_ups (due_on) where done_at is null;

create or replace function private.guard_follow_up_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Follow-ups are never deleted. Mark it done instead.';
  end if;
  if to_jsonb(new) - 'done_at' - 'done_by' is distinct from to_jsonb(old) - 'done_at' - 'done_by' then
    raise exception 'A follow-up cannot be edited.';
  end if;
  return new;
end;
$$;

create trigger follow_ups_a_guard before update or delete on public.follow_ups
  for each row execute function private.guard_follow_up_changes();
create trigger follow_ups_audit after insert or update or delete on public.follow_ups
  for each row execute function private.log_change();

create or replace function public.add_follow_up(
  p_admission_id uuid,
  p_note text,
  p_due_on date default null
)
returns public.follow_ups
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_note text := btrim(coalesce(p_note, ''));
  v_row public.follow_ups;
begin
  if not private.is_staff() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  if v_note = '' then
    raise exception 'Write a short note.';
  end if;
  if char_length(v_note) > 500 then
    raise exception 'The note is too long (500 letters at most).';
  end if;
  perform 1 from public.admissions a where a.id = p_admission_id;
  if not found then
    raise exception 'Admission not found.';
  end if;
  if p_due_on is not null and p_due_on < current_date - 1 then
    raise exception 'The reminder date is in the past.';
  end if;
  insert into public.follow_ups (admission_id, note, due_on)
  values (p_admission_id, v_note, p_due_on)
  returning * into v_row;
  return v_row;
end;
$$;

create or replace function public.complete_follow_up(p_follow_up_id uuid)
returns public.follow_ups
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.follow_ups;
begin
  if not private.is_staff() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  update public.follow_ups
     set done_at = now(), done_by = auth.uid()
   where id = p_follow_up_id and done_at is null
  returning * into v_row;
  if not found then
    raise exception 'This follow-up is already done or does not exist.';
  end if;
  return v_row;
end;
$$;

-- Removes a document from the lists. The record and the stored file stay.
create or replace function public.remove_document(p_document_id uuid)
returns public.documents
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_doc public.documents;
begin
  if not private.is_staff() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  update public.documents
     set replaced_at = now()
   where id = p_document_id and replaced_at is null
  returning * into v_doc;
  if not found then
    raise exception 'This document was already removed or does not exist.';
  end if;
  return v_doc;
end;
$$;

-- Dashboard: follow-ups that are due today or late.
create view public.attention_followups with (security_invoker = true) as
select
  f.id as follow_up_id,
  f.admission_id,
  a.student_id,
  s.full_name as student_name,
  s.phone,
  a.programme_name,
  f.note,
  f.due_on,
  greatest(current_date - f.due_on, 0)::integer as days_late
from public.follow_ups f
join public.admissions a on a.id = f.admission_id
join public.students s on s.id = a.student_id
where f.done_at is null
  and f.due_on is not null
  and f.due_on <= current_date;

alter table public.follow_ups enable row level security;
revoke all on table public.follow_ups from anon, authenticated;
grant select on table public.follow_ups to authenticated;
create policy follow_ups_select on public.follow_ups
  for select to authenticated using ((select private.is_staff()));

revoke all on public.attention_followups from anon, authenticated;
grant select on public.attention_followups to authenticated;

revoke all on function public.add_follow_up(uuid, text, date) from public, anon, authenticated;
grant execute on function public.add_follow_up(uuid, text, date) to authenticated;
revoke all on function public.complete_follow_up(uuid) from public, anon, authenticated;
grant execute on function public.complete_follow_up(uuid) to authenticated;
revoke all on function public.remove_document(uuid) from public, anon, authenticated;
grant execute on function public.remove_document(uuid) to authenticated;

insert into public.app_migrations (version) values ('0034_followups_and_documents');

commit;
