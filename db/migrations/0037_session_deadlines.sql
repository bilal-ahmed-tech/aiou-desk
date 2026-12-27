-- 0037: AIOU last dates per session, entered by the owner and shown on the dashboard.

begin;

create table public.session_deadlines (
  id uuid not null default gen_random_uuid() primary key,
  session_code text not null unique check (session_code ~ '^\d{4}-(spring|autumn)$'),
  admissions_close_on date,
  fees_close_on date,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

create trigger session_deadlines_audit after insert or update or delete on public.session_deadlines
  for each row execute function private.log_change();

alter table public.session_deadlines enable row level security;
revoke all on table public.session_deadlines from anon, authenticated;
grant select on table public.session_deadlines to authenticated;
create policy session_deadlines_select on public.session_deadlines
  for select to authenticated using ((select private.is_staff()));

create or replace function public.set_session_deadlines(p_session text, p_admissions_close_on date, p_fees_close_on date)
returns public.session_deadlines
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.session_deadlines;
begin
  if not private.is_owner() then
    raise exception 'Only the owner can set these dates.' using errcode = '42501';
  end if;
  if p_session is null or p_session !~ '^\d{4}-(spring|autumn)$' then
    raise exception 'Choose a valid session.';
  end if;
  insert into public.session_deadlines (session_code, admissions_close_on, fees_close_on, updated_by)
  values (p_session, p_admissions_close_on, p_fees_close_on, auth.uid())
  on conflict (session_code) do update
    set admissions_close_on = excluded.admissions_close_on,
        fees_close_on = excluded.fees_close_on,
        updated_at = now(),
        updated_by = auth.uid()
  returning * into v_row;
  return v_row;
end;
$$;
revoke all on function public.set_session_deadlines(text, date, date) from public, anon, authenticated;
grant execute on function public.set_session_deadlines(text, date, date) to authenticated;

insert into public.app_migrations (version) values ('0037_session_deadlines');

commit;
