-- AIOU Desk, migration 0010: every month's report in one call
-- Run ONCE in Supabase Dashboard -> SQL Editor, after 0001 to 0009.
--
-- dashboard_by_month() returns one row per month, from the first month with any
-- activity up to the current month. The dashboard adds the rows up for the overall
-- report and picks one row when a month is chosen.
-- Commission and net are NULL unless the user may see commission.

begin;

create or replace function public.dashboard_by_month()
returns table (
  month_start date,
  commission_earned bigint,
  commission_unknown integer,
  collected bigint,
  other_income bigint,
  expenses bigint,
  net bigint,
  still_to_collect bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Asia/Karachi')::date;
  v_see boolean := private.can_see_commission();
  v_first date;
  v_still bigint;
begin
  if not private.is_staff() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;

  select coalesce(sum(b.balance_due), 0) into v_still
  from public.admission_balances b
  join public.admissions a on a.id = b.admission_id
  where a.status <> 'cancelled';

  select date_trunc('month', min(d))::date into v_first
  from (
    select min(a.confirmed_on) as d from public.admissions a where a.confirmed_on is not null
    union all select min(p.paid_on) from public.payments p where p.status = 'posted'
    union all select min(r.returned_on) from public.refunds r where r.status = 'posted'
    union all select min(e.entry_date) from public.ledger_entries e where e.status = 'posted'
  ) x;
  v_first := least(coalesce(v_first, date_trunc('month', v_today)::date),
                   date_trunc('month', v_today)::date);

  return query
  with months as (
    select g::date as m
    from generate_series(v_first, date_trunc('month', v_today)::date, interval '1 month') g
  ),
  comm as (
    select date_trunc('month', a.confirmed_on)::date as m,
           coalesce(sum(am.commission), 0) as earned,
           (count(*) filter (where am.commission is null))::integer as unknown
    from public.admission_money am
    join public.admissions a on a.id = am.admission_id
    where v_see and a.status = 'confirmed' and a.confirmed_on is not null
    group by 1
  ),
  paid as (
    select date_trunc('month', p.paid_on)::date as m, sum(p.amount) as amt
    from public.payments p
    where p.status = 'posted' and not p.paid_direct_to_aiou
    group by 1
  ),
  refunded as (
    select date_trunc('month', r.returned_on)::date as m, sum(r.amount) as amt
    from public.refunds r
    where r.status = 'posted'
    group by 1
  ),
  ledger as (
    select date_trunc('month', e.entry_date)::date as m,
           coalesce(sum(e.amount) filter (where e.kind = 'income'), 0) as income,
           coalesce(sum(e.amount) filter (where e.kind = 'expense'), 0) as expense
    from public.ledger_entries e
    where e.status = 'posted'
    group by 1
  )
  select
    months.m,
    case when v_see then coalesce(comm.earned, 0)::bigint end,
    case when v_see then coalesce(comm.unknown, 0) end,
    (coalesce(paid.amt, 0) - coalesce(refunded.amt, 0))::bigint,
    coalesce(ledger.income, 0)::bigint,
    coalesce(ledger.expense, 0)::bigint,
    case when v_see
         then (coalesce(comm.earned, 0) + coalesce(ledger.income, 0) - coalesce(ledger.expense, 0))::bigint
    end,
    v_still
  from months
  left join comm on comm.m = months.m
  left join paid on paid.m = months.m
  left join refunded on refunded.m = months.m
  left join ledger on ledger.m = months.m
  order by months.m desc;
end;
$$;

revoke all on function public.dashboard_by_month() from public, anon, authenticated;
grant execute on function public.dashboard_by_month() to authenticated;

insert into public.app_migrations (version) values ('0010_dashboard_by_month');

commit;
