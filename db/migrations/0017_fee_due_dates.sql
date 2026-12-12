-- 0017: a "pay the rest by" date on each fee.
-- fee_items.due_date already exists. This migration lets staff set it, makes a fee
-- count as due once its date arrives (even before its session starts), and tells the
-- dashboard how much of a balance is overdue.
begin;

-- 1. fee_item_status gets due_date, and is_due also turns true when the date arrives.
create or replace view public.fee_item_status with (security_invoker = true) as
select
  b.*,
  (
    b.kind = 'extra'
    or b.session_code is null
    or private.session_rank(b.session_code) <= private.session_rank(private.current_session())
    or (fi.due_date is not null and fi.due_date <= (now() at time zone 'Asia/Karachi')::date)
  ) as is_due,
  fi.due_date
from public.fee_item_balances b
join public.fee_items fi on fi.id = b.fee_item_id;

-- 2. attention_balances keeps its columns and adds how much is overdue, and since when.
create or replace view public.attention_balances with (security_invoker = true) as
with due as (
  select
    f.admission_id,
    sum(f.remaining)::integer as due_now,
    count(*)::integer as items_due,
    coalesce(sum(f.remaining) filter (
      where f.due_date is not null and f.due_date < (now() at time zone 'Asia/Karachi')::date
    ), 0)::integer as overdue,
    min(f.due_date) filter (
      where f.due_date is not null and f.due_date < (now() at time zone 'Asia/Karachi')::date
    ) as overdue_since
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
  bal.balance_due,
  least(d.overdue, bal.balance_due)::integer as overdue_amount,
  d.overdue_since
from due d
join public.admissions a on a.id = d.admission_id
join public.students s on s.id = a.student_id
join public.admission_balances bal on bal.admission_id = a.id
where a.status <> 'cancelled' and least(d.due_now, bal.balance_due) > 0;

-- 3. Set or clear the date. Both roles may do it: it is a note about when the student
--    promised to pay, not a change to the money.
create or replace function public.set_fee_due_date(p_fee_item_id uuid, p_due_date date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_adm uuid;
  v_status public.admission_status;
  v_remaining integer;
  v_today date := (now() at time zone 'Asia/Karachi')::date;
begin
  if not private.is_staff() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;

  select f.admission_id into v_adm from public.fee_items f where f.id = p_fee_item_id for update;
  if not found then
    raise exception 'Fee not found.';
  end if;
  select a.status into v_status from public.admissions a where a.id = v_adm;
  if v_status = 'cancelled' then
    raise exception 'This admission is cancelled.';
  end if;

  if p_due_date is not null then
    if p_due_date < v_today then
      raise exception 'Pick today or a later date.';
    end if;
    if p_due_date > v_today + 730 then
      raise exception 'That date is too far away.';
    end if;
    select s.remaining into v_remaining from public.fee_item_status s where s.fee_item_id = p_fee_item_id;
    if coalesce(v_remaining, 0) <= 0 then
      raise exception 'Nothing is left to pay on this fee.';
    end if;
  end if;

  update public.fee_items set due_date = p_due_date where id = p_fee_item_id;
end;
$$;

revoke all on function public.set_fee_due_date(uuid, date) from public, anon, authenticated;
grant execute on function public.set_fee_due_date(uuid, date) to authenticated;

insert into public.app_migrations (version) values ('0017_fee_due_dates');

commit;
