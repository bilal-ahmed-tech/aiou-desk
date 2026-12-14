-- One query for the ledger's income and expense totals, in place of reading every row in chunks.
-- It runs as the caller, so the usual staff-only access rules still apply.

create or replace function public.ledger_totals(p_from date default null, p_to date default null)
returns table (income bigint, expense bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    coalesce(sum(amount) filter (where kind = 'income'), 0)::bigint,
    coalesce(sum(amount) filter (where kind = 'expense'), 0)::bigint
  from public.ledger_entries
  where status = 'posted'
    and (p_from is null or entry_date >= p_from)
    and (p_to is null or entry_date < p_to)
$$;

revoke all on function public.ledger_totals(date, date) from public, anon;
grant execute on function public.ledger_totals(date, date) to authenticated;

insert into public.app_migrations (version) values ('0022_ledger_totals');
