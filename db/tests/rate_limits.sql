-- Rate limit counter: counts, blocks at the limit, separate buckets, bad input refused, and only the
-- service role may call it. Run in the Supabase SQL editor. It ends with an error on purpose, so
-- nothing is kept: read the "ROLLBACK RESULT" line. A clean run says "all 12 checks passed".
do $$
declare
  r record;
  n integer := 0;
begin
  -- 1-4: two hits are allowed, the third is not, and the retry time is positive.
  select * into r from public.hit_rate_limit('test:a', 2, 60); assert r.allowed and r.remaining = 1, 'first hit'; n := n + 1;
  select * into r from public.hit_rate_limit('test:a', 2, 60); assert r.allowed and r.remaining = 0, 'second hit'; n := n + 1;
  select * into r from public.hit_rate_limit('test:a', 2, 60); assert not r.allowed and r.remaining = 0, 'third hit blocked'; n := n + 1;
  assert r.retry_after between 1 and 60, 'retry_after is within the window'; n := n + 1;

  -- 5: another bucket is not affected.
  select * into r from public.hit_rate_limit('test:b', 2, 60); assert r.allowed, 'separate bucket'; n := n + 1;

  -- 6-7: a limit of 1 lets the first hit through and blocks the second.
  select * into r from public.hit_rate_limit('test:c', 1, 3600); assert r.allowed, 'limit of 1, first'; n := n + 1;
  select * into r from public.hit_rate_limit('test:c', 1, 3600); assert not r.allowed, 'limit of 1, second blocked'; n := n + 1;

  -- 8-10: bad input is refused.
  begin perform public.hit_rate_limit('', 1, 60); assert false, 'empty bucket accepted'; exception when raise_exception then n := n + 1; end;
  begin perform public.hit_rate_limit('x', 0, 60); assert false, 'zero limit accepted'; exception when raise_exception then n := n + 1; end;
  begin perform public.hit_rate_limit('x', 1, 0); assert false, 'zero window accepted'; exception when raise_exception then n := n + 1; end;

  -- 11-12: nobody but the service role may call it, and nobody may read the table.
  assert not has_function_privilege('anon', 'public.hit_rate_limit(text,integer,integer)', 'execute')
     and not has_function_privilege('authenticated', 'public.hit_rate_limit(text,integer,integer)', 'execute')
     and has_function_privilege('service_role', 'public.hit_rate_limit(text,integer,integer)', 'execute'), 'function grants';
  n := n + 1;
  assert not has_table_privilege('anon', 'public.rate_limits', 'select')
     and not has_table_privilege('authenticated', 'public.rate_limits', 'select'), 'table grants';
  n := n + 1;

  raise exception 'ROLLBACK RESULT: all % checks passed', n;
end $$;
