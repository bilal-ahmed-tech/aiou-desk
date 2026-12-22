-- 0032_rate_limits.sql
-- A small, shared counter behind the app's rate limits (sign-in, recovery, password change,
-- password reveal, uploads, exports, import, Sync now, team changes, document views).
--
-- Why in the database: the app runs as many short-lived server instances, so a counter kept in one
-- instance's memory would not see the others. One row per bucket and time window is enough.
--
-- Who may call it: only the server, with the service-role key. Anonymous visitors and signed-in
-- users cannot call hit_rate_limit directly, so nobody can fill another person's bucket.
-- The bucket name is a hash made by the app (rule name + hash of IP or user id), so no IP address
-- or email is stored here.

begin;

create table if not exists public.rate_limits (
  bucket text not null check (length(bucket) between 1 and 200),
  window_start timestamptz not null,
  hits integer not null default 0 check (hits >= 0),
  primary key (bucket, window_start)
);

-- Row security on with no policy: no one but the function below can touch the table.
alter table public.rate_limits enable row level security;
revoke all on table public.rate_limits from anon, authenticated;

-- Used by the clean-up inside hit_rate_limit.
create index if not exists rate_limits_window_idx on public.rate_limits (window_start);

-- Counts one hit and says whether it is still within the limit.
-- Fixed windows: the count starts again when the window ends. A burst across the edge of two
-- windows can reach twice the limit once, which is fine for this purpose.
create or replace function public.hit_rate_limit(p_bucket text, p_limit integer, p_window_seconds integer)
returns table (allowed boolean, remaining integer, retry_after integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_start timestamptz;
  v_hits integer;
begin
  if p_bucket is null or length(p_bucket) not between 1 and 200 then
    raise exception 'Bad rate limit bucket';
  end if;
  if p_limit is null or p_limit not between 1 and 10000
     or p_window_seconds is null or p_window_seconds not between 1 and 86400 then
    raise exception 'Bad rate limit setting';
  end if;

  v_start := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);

  insert into public.rate_limits as r (bucket, window_start, hits)
  values (p_bucket, v_start, 1)
  on conflict (bucket, window_start) do update set hits = r.hits + 1
  returning r.hits into v_hits;

  -- Housekeeping on about one call in fifty: forget windows older than a day.
  if random() < 0.02 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;

  allowed := v_hits <= p_limit;
  remaining := greatest(p_limit - v_hits, 0);
  retry_after := case
    when allowed then 0
    else greatest(ceil(extract(epoch from (v_start + make_interval(secs => p_window_seconds) - now())))::integer, 1)
  end;
  return next;
end;
$$;

revoke all on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;

insert into public.app_migrations (version) values ('0032_rate_limits');

commit;
