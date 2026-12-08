-- AIOU Desk, migration 0007: dashboard, commission and attention lists
-- Run ONCE in Supabase Dashboard -> SQL Editor, after 0001 to 0006.

begin;

-- 1. Who may see commission -----------------------------------------------
create or replace function private.can_see_commission()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_owner()
         or (private.is_staff() and private.assistant_can_see_commission())
$$;
revoke all on function private.can_see_commission() from public;
grant execute on function private.can_see_commission() to authenticated;

-- 2. Fee items with a "due now" flag ---------------------------------------
-- A semester is due once its session has arrived. Extra fees are due at once.
create view public.fee_item_status with (security_invoker = true) as
select
  b.*,
  (
    b.kind = 'extra'
    or b.session_code is null
    or private.session_rank(b.session_code) <= private.session_rank(private.current_session())
  ) as is_due
from public.fee_item_balances b;

-- 3. Money per admission, including commission (hidden unless allowed) -----
-- commission is NULL when it cannot be known yet (an AIOU fee is missing).
create view public.admission_money with (security_invoker = true) as
select
  b.admission_id,
  b.total_fees,
  b.total_discount,
  b.total_due,
  case when private.can_see_commission() then c.aiou_total end as aiou_total,
  case when private.can_see_commission() and c.fees_missing = 0
       then b.total_due - c.aiou_total end as commission,
  case when private.can_see_commission() then c.fees_missing end as aiou_fee_missing,
  case when private.can_see_commission() then c.fees_unconfirmed end as aiou_fee_unconfirmed
from public.admission_balances b
left join (
  select
    fi.admission_id,
    coalesce(sum(sc.aiou_fee), 0)::integer as aiou_total,
    (count(*) filter (where sc.aiou_fee is null))::integer as fees_missing,
    (count(*) filter (where sc.aiou_fee is not null and not sc.aiou_fee_confirmed))::integer
      as fees_unconfirmed
  from public.fee_items fi
  left join public.semester_costs sc on sc.fee_item_id = fi.id
  group by fi.admission_id
) c on c.admission_id = b.admission_id;

-- 4. List of admissions for the students page -------------------------------
create view public.admission_list with (security_invoker = true) as
select
  a.id as admission_id,
  a.student_id,
  s.full_name as student_name,
  s.father_name,
  s.cnic,
  s.phone,
  a.programme_code,
  a.programme_name,
  a.delivery_mode,
  a.campus_code,
  a.start_session,
  a.semester_count,
  a.status,
  a.needs_check,
  a.checked_at,
  a.created_at,
  b.total_due,
  b.paid_total,
  b.balance_due,
  b.credit
from public.admissions a
join public.students s on s.id = a.student_id
join public.admission_balances b on b.admission_id = a.id;

-- 5. Needs attention --------------------------------------------------------
create view public.attention_objections with (security_invoker = true) as
select
  o.id as objection_id,
  o.admission_id,
  a.student_id,
  s.full_name as student_name,
  a.programme_name,
  o.objected_on,
  o.note,
  ((now() at time zone 'Asia/Karachi')::date - o.objected_on) as days_open
from public.objections o
join public.admissions a on a.id = o.admission_id
join public.students s on s.id = a.student_id
where o.resolved_at is null and a.status <> 'cancelled';

create view public.attention_unchecked with (security_invoker = true) as
select
  a.id as admission_id,
  a.student_id,
  s.full_name as student_name,
  a.programme_name,
  a.confirmed_on
from public.admissions a
join public.students s on s.id = a.student_id
where a.status = 'confirmed' and a.needs_check and a.checked_at is null;

-- In process for longer than the "no news" number of days (a setting).
create view public.attention_no_news with (security_invoker = true) as
select
  a.id as admission_id,
  a.student_id,
  s.full_name as student_name,
  a.programme_name,
  coalesce(a.submitted_on, (a.created_at at time zone 'Asia/Karachi')::date) as waiting_since,
  ((now() at time zone 'Asia/Karachi')::date
    - coalesce(a.submitted_on, (a.created_at at time zone 'Asia/Karachi')::date)) as days_waiting
from public.admissions a
join public.students s on s.id = a.student_id
where a.status = 'in_process'
  and ((now() at time zone 'Asia/Karachi')::date
        - coalesce(a.submitted_on, (a.created_at at time zone 'Asia/Karachi')::date))
      >= (select st.no_news_days from public.settings st where st.id);

-- Money the student owes now: extra fees and semesters whose session has come.
create view public.attention_balances with (security_invoker = true) as
with due as (
  select
    f.admission_id,
    sum(f.remaining)::integer as due_now,
    count(*)::integer as items_due
  from public.fee_item_status f
  where f.is_due and f.remaining > 0
  group by f.admission_id
)
select
  a.id as admission_id,
  a.student_id,
  s.full_name as student_name,
  s.phone,
  a.programme_name,
  least(d.due_now, bal.balance_due)::integer as due_now,
  d.items_due,
  bal.balance_due
from due d
join public.admissions a on a.id = d.admission_id
join public.students s on s.id = a.student_id
join public.admission_balances bal on bal.admission_id = a.id
where a.status <> 'cancelled' and least(d.due_now, bal.balance_due) > 0;

-- Advance admissions whose session is the current one or the next one.
create view public.attention_advance with (security_invoker = true) as
select
  a.id as admission_id,
  a.student_id,
  s.full_name as student_name,
  a.programme_name,
  a.start_session
from public.admissions a
join public.students s on s.id = a.student_id
where a.status = 'advance'
  and private.session_rank(a.start_session)
      <= private.session_rank(private.current_session()) + 1;

-- Owner only: AIOU fees that are missing or copied but not yet confirmed.
create view public.attention_aiou_fees with (security_invoker = true) as
select
  m.admission_id,
  a.student_id,
  s.full_name as student_name,
  a.programme_name,
  m.aiou_fee_missing,
  m.aiou_fee_unconfirmed
from public.admission_money m
join public.admissions a on a.id = m.admission_id
join public.students s on s.id = a.student_id
where private.can_see_commission()
  and a.status <> 'cancelled'
  and (m.aiou_fee_missing > 0 or m.aiou_fee_unconfirmed > 0);

-- 6. This month at a glance -------------------------------------------------
-- Commission and net are NULL unless the user may see commission.
create or replace function public.dashboard_month(p_month date default null)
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
  v_start date;
  v_end date;
  v_see boolean := private.can_see_commission();
  v_comm bigint := 0;
  v_unknown integer := 0;
  v_collected bigint;
  v_income bigint;
  v_expense bigint;
  v_still bigint;
begin
  if not private.is_staff() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;

  v_start := date_trunc('month', coalesce(p_month, v_today))::date;
  v_end := (date_trunc('month', coalesce(p_month, v_today)) + interval '1 month')::date;

  if v_see then
    select coalesce(sum(m.commission), 0),
           (count(*) filter (where m.commission is null))::integer
      into v_comm, v_unknown
    from public.admission_money m
    join public.admissions a on a.id = m.admission_id
    where a.status = 'confirmed' and a.confirmed_on >= v_start and a.confirmed_on < v_end;
  end if;

  select coalesce(sum(p.amount), 0) into v_collected
  from public.payments p
  where p.status = 'posted' and not p.paid_direct_to_aiou
    and p.paid_on >= v_start and p.paid_on < v_end;

  v_collected := v_collected - (
    select coalesce(sum(r.amount), 0)
    from public.refunds r
    where r.status = 'posted' and r.returned_on >= v_start and r.returned_on < v_end
  );

  select coalesce(sum(e.amount) filter (where e.kind = 'income'), 0),
         coalesce(sum(e.amount) filter (where e.kind = 'expense'), 0)
    into v_income, v_expense
  from public.ledger_entries e
  where e.status = 'posted' and e.entry_date >= v_start and e.entry_date < v_end;

  select coalesce(sum(b.balance_due), 0) into v_still
  from public.admission_balances b
  join public.admissions a on a.id = b.admission_id
  where a.status <> 'cancelled';

  return query
  select
    v_start,
    case when v_see then v_comm end,
    case when v_see then v_unknown end,
    v_collected,
    v_income,
    v_expense,
    case when v_see then v_comm + v_income - v_expense end,
    v_still;
end;
$$;

revoke all on function public.dashboard_month(date) from public, anon, authenticated;
grant execute on function public.dashboard_month(date) to authenticated;

-- 7. Grants ------------------------------------------------------------------
revoke all on public.fee_item_status from anon, authenticated;
revoke all on public.admission_money from anon, authenticated;
revoke all on public.admission_list from anon, authenticated;
revoke all on public.attention_objections from anon, authenticated;
revoke all on public.attention_unchecked from anon, authenticated;
revoke all on public.attention_no_news from anon, authenticated;
revoke all on public.attention_balances from anon, authenticated;
revoke all on public.attention_advance from anon, authenticated;
revoke all on public.attention_aiou_fees from anon, authenticated;

grant select on public.fee_item_status to authenticated;
grant select on public.admission_money to authenticated;
grant select on public.admission_list to authenticated;
grant select on public.attention_objections to authenticated;
grant select on public.attention_unchecked to authenticated;
grant select on public.attention_no_news to authenticated;
grant select on public.attention_balances to authenticated;
grant select on public.attention_advance to authenticated;
grant select on public.attention_aiou_fees to authenticated;

-- 8. Done ----------------------------------------------------------------------
insert into public.app_migrations (version) values ('0007_dashboard');

commit;
