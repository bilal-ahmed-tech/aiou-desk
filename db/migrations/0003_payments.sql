-- AIOU Desk, migration 0003: payments, receipts, voiding, balances
-- Run ONCE in Supabase Dashboard -> SQL Editor, after 0001 and 0002.

begin;

-- 1. Types ----------------------------------------------------------------
create type public.payment_method as enum
  ('cash', 'abl', 'mcb', 'fwbl', 'nbp', 'upaisa', 'easypaisa', 'jazzcash', 'one_link', 'other');
create type public.payment_status as enum ('posted', 'voided');

-- 2. Receipt counter (gapless: a failed payment never uses up a number) ---
create table public.receipt_counter (
  id boolean primary key default true check (id),
  last_number integer not null default 0
);
insert into public.receipt_counter (id) values (true);
alter table public.receipt_counter enable row level security;
revoke all on table public.receipt_counter from anon, authenticated;

-- 3. Payments -------------------------------------------------------------
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  receipt_seq integer not null unique,
  receipt_no text generated always as ('RCP-' || lpad(receipt_seq::text, 4, '0')) stored,
  admission_id uuid not null references public.admissions (id) on delete restrict,
  amount integer not null check (amount > 0),
  paid_on date not null,
  method public.payment_method not null,
  note text,
  proof_path text,
  -- true when the student paid the AIOU challan himself: it counts toward what
  -- the student has paid, but it is not money the office received.
  paid_direct_to_aiou boolean not null default false,
  status public.payment_status not null default 'posted',
  void_reason text,
  voided_by uuid references auth.users (id) on delete set null,
  voided_at timestamptz,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payments_other_needs_note check
    (method <> 'other' or length(btrim(coalesce(note, ''))) > 0),
  constraint payments_void_ok check
    ((status = 'voided') = (void_reason is not null and voided_at is not null))
);
create unique index payments_receipt_no_key on public.payments (receipt_no);
create index payments_admission_idx on public.payments (admission_id, paid_on);
create index payments_paid_on_idx on public.payments (paid_on);

-- 4. Which fee item each payment filled -----------------------------------
create table public.payment_allocations (
  payment_id uuid not null references public.payments (id) on delete restrict,
  fee_item_id uuid not null references public.fee_items (id) on delete restrict,
  amount integer not null check (amount > 0),
  primary key (payment_id, fee_item_id)
);
create index payment_allocations_fee_item_idx on public.payment_allocations (fee_item_id);

-- 5. Guards: money records are voided, never edited or deleted ------------
create or replace function private.guard_payment_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Payments are never deleted. Void the payment instead.';
  end if;

  if old.status = 'voided' then
    raise exception 'A voided payment cannot be changed.';
  end if;

  if new.receipt_seq is distinct from old.receipt_seq
     or new.admission_id is distinct from old.admission_id
     or new.amount is distinct from old.amount
     or new.paid_on is distinct from old.paid_on
     or new.method is distinct from old.method
     or new.paid_direct_to_aiou is distinct from old.paid_direct_to_aiou
     or new.created_by is distinct from old.created_by
     or new.created_at is distinct from old.created_at then
    raise exception 'A payment cannot be edited. Void it and enter a new one.';
  end if;

  return new;
end;
$$;

create or replace function private.guard_allocation_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Payment allocations cannot be changed or deleted.';
end;
$$;

-- A fee cannot be lowered below what has already been allocated to it.
create or replace function private.guard_fee_not_below_paid()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  allocated integer;
begin
  if new.student_fee < old.student_fee then
    select coalesce(sum(pa.amount), 0)::integer
      into allocated
    from public.payment_allocations pa
    join public.payments p on p.id = pa.payment_id and p.status = 'posted'
    where pa.fee_item_id = new.id;

    if new.student_fee < allocated then
      raise exception 'This fee is lower than the % already paid against it. Void the payment first.', allocated;
    end if;
  end if;
  return new;
end;
$$;

-- 6. Triggers -------------------------------------------------------------
create trigger payments_a_guard before update or delete on public.payments
  for each row execute function private.guard_payment_changes();
create trigger payments_b_updated_at before update on public.payments
  for each row execute function private.set_updated_at();
create trigger payments_audit after insert or update or delete on public.payments
  for each row execute function private.log_change();

create trigger payment_allocations_a_guard before update or delete on public.payment_allocations
  for each row execute function private.guard_allocation_changes();
create trigger payment_allocations_audit after insert on public.payment_allocations
  for each row execute function private.log_change('payment_id');

create trigger fee_items_e_guard_paid before update on public.fee_items
  for each row execute function private.guard_fee_not_below_paid();

-- 7. Balance views --------------------------------------------------------
-- The discount comes off the semester fees in order, starting with semester 1.
-- Extra fees are never discounted. Voided payments are ignored.
create view public.fee_item_balances with (security_invoker = true) as
with items as (
  select
    fi.id as fee_item_id,
    fi.admission_id,
    fi.kind,
    fi.semester_number,
    fi.session_code,
    fi.description,
    fi.student_fee,
    fi.created_at,
    a.discount_type,
    a.discount_value,
    sum(case when fi.kind = 'semester' then fi.student_fee else 0 end)
      over (partition by fi.admission_id) as semesters_total,
    coalesce(
      sum(case when fi.kind = 'semester' then fi.student_fee else 0 end)
        over (partition by fi.admission_id order by fi.semester_number
              rows between unbounded preceding and 1 preceding),
      0
    ) as semesters_before
  from public.fee_items fi
  join public.admissions a on a.id = fi.admission_id
),
discounted as (
  select
    i.*,
    least(
      i.semesters_total,
      case i.discount_type
        when 'fixed' then i.discount_value
        when 'percent' then round(i.semesters_total * i.discount_value / 100.0)::bigint
        else 0
      end
    ) as discount_total
  from items i
),
priced as (
  select
    d.*,
    case when d.kind = 'semester'
      then least(d.student_fee, greatest(0, d.discount_total - d.semesters_before))
      else 0
    end as discount_applied
  from discounted d
)
select
  p.fee_item_id,
  p.admission_id,
  p.kind,
  p.semester_number,
  p.session_code,
  p.description,
  p.created_at,
  p.student_fee,
  p.discount_applied::integer as discount_applied,
  (p.student_fee - p.discount_applied)::integer as amount_due,
  coalesce(paid.amount, 0)::integer as paid,
  greatest(p.student_fee - p.discount_applied - coalesce(paid.amount, 0), 0)::integer as remaining
from priced p
left join lateral (
  select sum(pa.amount) as amount
  from public.payment_allocations pa
  join public.payments pay on pay.id = pa.payment_id and pay.status = 'posted'
  where pa.fee_item_id = p.fee_item_id
) paid on true;

create view public.admission_balances with (security_invoker = true) as
select
  a.id as admission_id,
  coalesce(f.total_fees, 0)::integer as total_fees,
  coalesce(f.total_discount, 0)::integer as total_discount,
  coalesce(f.total_due, 0)::integer as total_due,
  coalesce(p.paid_total, 0)::integer as paid_total,
  coalesce(p.office_total, 0)::integer as paid_to_office,
  coalesce(p.direct_total, 0)::integer as paid_direct_to_aiou,
  greatest(coalesce(f.total_due, 0) - coalesce(p.paid_total, 0), 0)::integer as balance_due,
  greatest(coalesce(p.paid_total, 0) - coalesce(f.total_due, 0), 0)::integer as credit
from public.admissions a
left join (
  select
    b.admission_id,
    sum(b.student_fee) as total_fees,
    sum(b.discount_applied) as total_discount,
    sum(b.amount_due) as total_due
  from public.fee_item_balances b
  group by b.admission_id
) f on f.admission_id = a.id
left join (
  select
    pay.admission_id,
    sum(pay.amount) as paid_total,
    sum(pay.amount) filter (where not pay.paid_direct_to_aiou) as office_total,
    sum(pay.amount) filter (where pay.paid_direct_to_aiou) as direct_total
  from public.payments pay
  where pay.status = 'posted'
  group by pay.admission_id
) p on p.admission_id = a.id;

-- One line per payment, with the balance after it. Used by receipts and statements.
create view public.payment_ledger with (security_invoker = true) as
with running as (
  select
    p.*,
    sum(case when p.status = 'posted' then p.amount else 0 end)
      over (partition by p.admission_id order by p.paid_on, p.receipt_seq
            rows between unbounded preceding and current row) as paid_running
  from public.payments p
)
select
  r.id as payment_id,
  r.admission_id,
  r.receipt_no,
  r.paid_on,
  r.method,
  r.amount,
  r.status,
  r.void_reason,
  r.note,
  r.proof_path,
  r.proof_path is not null as has_proof,
  r.paid_direct_to_aiou,
  r.created_by,
  r.created_at,
  r.paid_running::integer as paid_running,
  greatest(b.total_due - r.paid_running, 0)::integer as balance_after
from running r
join public.admission_balances b on b.admission_id = r.admission_id;

-- 8. Functions the app calls ----------------------------------------------
-- Records a payment and fills the oldest unpaid items first
-- (extra fees first, then semesters in order). Anything left over is credit.
create or replace function public.record_payment(
  p_admission_id uuid,
  p_amount integer,
  p_method public.payment_method,
  p_paid_on date default null,
  p_note text default null,
  p_proof_path text default null,
  p_paid_direct_to_aiou boolean default false
)
returns public.payments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Asia/Karachi')::date;
  v_date date;
  v_status public.admission_status;
  v_seq integer;
  v_payment public.payments;
  v_left integer;
  v_take integer;
  r record;
begin
  if not private.is_staff() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;

  v_date := coalesce(p_paid_on, v_today);

  if p_amount is null or p_amount <= 0 then
    raise exception 'Amount must be more than zero.';
  end if;
  if p_method = 'other' and length(btrim(coalesce(p_note, ''))) = 0 then
    raise exception 'Write a short note when the method is "Other".';
  end if;
  if v_date > v_today + 1 then
    raise exception 'The payment date cannot be in the future.';
  end if;
  if v_date < date '2020-01-01' then
    raise exception 'The payment date is too old.';
  end if;

  -- Lock the admission so two payments cannot fill the same fee twice.
  select a.status into v_status
  from public.admissions a
  where a.id = p_admission_id
  for update;

  if not found then
    raise exception 'Admission not found.';
  end if;
  if v_status = 'cancelled' then
    raise exception 'This admission is cancelled. Payments cannot be added.';
  end if;

  update public.receipt_counter
     set last_number = last_number + 1
   where id
  returning last_number into v_seq;

  insert into public.payments
    (receipt_seq, admission_id, amount, paid_on, method, note, proof_path,
     paid_direct_to_aiou, created_by)
  values
    (v_seq, p_admission_id, p_amount, v_date, p_method,
     nullif(btrim(p_note), ''), nullif(btrim(p_proof_path), ''),
     coalesce(p_paid_direct_to_aiou, false), (select auth.uid()))
  returning * into v_payment;

  v_left := p_amount;
  for r in
    select b.fee_item_id, b.remaining
    from public.fee_item_balances b
    where b.admission_id = p_admission_id and b.remaining > 0
    order by (b.kind = 'semester'), b.semester_number, b.created_at
  loop
    exit when v_left <= 0;
    v_take := least(r.remaining, v_left);
    insert into public.payment_allocations (payment_id, fee_item_id, amount)
    values (v_payment.id, r.fee_item_id, v_take);
    v_left := v_left - v_take;
  end loop;

  return v_payment;
end;
$$;

-- Voids a payment. Owner only, and a reason is required.
create or replace function public.void_payment(p_payment_id uuid, p_reason text)
returns public.payments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payment public.payments;
begin
  if not private.is_owner() then
    raise exception 'Only the owner can void a payment.' using errcode = '42501';
  end if;
  if length(btrim(coalesce(p_reason, ''))) < 3 then
    raise exception 'Give a reason for voiding this payment.';
  end if;

  update public.payments
     set status = 'voided',
         void_reason = btrim(p_reason),
         voided_by = (select auth.uid()),
         voided_at = now()
   where id = p_payment_id and status = 'posted'
  returning * into v_payment;

  if not found then
    raise exception 'Payment not found, or it is already voided.';
  end if;

  return v_payment;
end;
$$;

revoke all on function public.record_payment(uuid, integer, public.payment_method, date, text, text, boolean)
  from public, anon, authenticated;
grant execute on function public.record_payment(uuid, integer, public.payment_method, date, text, text, boolean)
  to authenticated;

revoke all on function public.void_payment(uuid, text) from public, anon, authenticated;
grant execute on function public.void_payment(uuid, text) to authenticated;

-- 9. Security: grants and row level security ------------------------------
alter table public.payments enable row level security;
revoke all on table public.payments from anon, authenticated;
grant select on table public.payments to authenticated;
-- Staff may only fix the note or the screenshot of a posted payment.
grant update (note, proof_path) on table public.payments to authenticated;

create policy payments_select on public.payments
  for select to authenticated using ((select private.is_staff()));
create policy payments_update_proof on public.payments
  for update to authenticated
  using ((select private.is_staff()) and status = 'posted')
  with check ((select private.is_staff()) and status = 'posted');

alter table public.payment_allocations enable row level security;
revoke all on table public.payment_allocations from anon, authenticated;
grant select on table public.payment_allocations to authenticated;

create policy payment_allocations_select on public.payment_allocations
  for select to authenticated using ((select private.is_staff()));

revoke all on public.fee_item_balances from anon, authenticated;
revoke all on public.admission_balances from anon, authenticated;
revoke all on public.payment_ledger from anon, authenticated;
grant select on public.fee_item_balances to authenticated;
grant select on public.admission_balances to authenticated;
grant select on public.payment_ledger to authenticated;

-- 10. Done ----------------------------------------------------------------
insert into public.app_migrations (version) values ('0003_payments');

commit;
