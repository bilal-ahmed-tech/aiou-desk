-- 0035: a small error log the owner can read (a free alternative to paid monitoring).
-- The server writes one row when a page or action throws: where, the error's message and Next.js's
-- digest. Never request bodies, headers, cookies or form values. Only the owner can read it.

begin;

create table public.app_errors (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  route text not null check (char_length(route) <= 200),
  kind text not null check (char_length(kind) <= 40),
  message text not null check (char_length(message) <= 300),
  digest text check (digest is null or char_length(digest) <= 80)
);
create index app_errors_time_idx on public.app_errors (occurred_at desc);

alter table public.app_errors enable row level security;
revoke all on table public.app_errors from anon, authenticated;
grant select on table public.app_errors to authenticated;
create policy app_errors_select on public.app_errors
  for select to authenticated using ((select private.is_owner()));

-- Only the server (service role) writes. Keeps the newest 90 days; about one call in fifty tidies up.
create or replace function public.log_app_error(p_route text, p_kind text, p_message text, p_digest text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.app_errors (route, kind, message, digest)
  values (left(coalesce(p_route, ''), 200), left(coalesce(p_kind, ''), 40), left(coalesce(p_message, ''), 300), left(p_digest, 80));
  if random() < 0.02 then
    delete from public.app_errors where occurred_at < now() - interval '90 days';
  end if;
end;
$$;
revoke all on function public.log_app_error(text, text, text, text) from public, anon, authenticated;
grant execute on function public.log_app_error(text, text, text, text) to service_role;

insert into public.app_migrations (version) values ('0035_app_errors');

commit;
