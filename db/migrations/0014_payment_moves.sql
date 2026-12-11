-- AIOU Desk, migration 0014: move a payment to another admission
-- Run ONCE in Supabase Dashboard -> SQL Editor, after 0001 to 0013.
--
-- "Student changes programme": the old admission is cancelled and a new one is
-- opened. The owner can move a posted payment so the money follows the student.
-- The payment keeps its receipt number; only its admission link and the fee
-- allocations change. Everything is written to the audit log.

begin;

-- 1. Guards -----------------------------------------------------------------
-- The guards below are the same as in 0003, except that while
-- move_payment() runs it sets the transaction-local flag 'aiou.moving_payment'.
-- While the flag is on, a payment may change ONLY its admission_id, and its
-- allocations may be deleted and rewritten. Nothing else can set the flag:
-- it is not a setting, a column or a function argument.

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

  if current_setting('aiou.moving_payment', true) = 'on' then
    if (to_jsonb(new) - 'admission_id' - 'updated_at')
       is distinct from (to_jsonb(old) - 'admission_id' - 'updated_at') then
      raise exception 'A payment cannot be edited. Void it and enter a new one.';
    end if;
    return new;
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
  if current_setting('aiou.moving_payment', true) = 'on' then
    if tg_op = 'DELETE' then
      return old;
    end if;
    return new;
  end if;
  raise exception 'Payment allocations cannot be changed or deleted.';
end;
$$;

-- Allocation deletes during a move are audited too (inserts already are).
drop trigger if exists payment_allocations_b_audit_delete on public.payment_allocations;
create trigger payment_allocations_b_audit_delete after delete on public.payment_allocations
  for each row execute function private.log_change('payment_id');

-- 2. move_payment ------------------------------------------------------------
-- Moves a posted payment to a different admission. Owner only. The payment
-- keeps its receipt number, date, method, note and proof; the amount is
-- re-allocated across the target admission's unpaid fee items, oldest first,
-- exactly like record_payment. Any leftover stays as credit on the target.
create or replace function public.move_payment(p_payment_id uuid, p_to_admission_id uuid)
returns public.payments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payment public.payments;
  v_target_status public.admission_status;
  v_left integer;
  v_take integer;
  r record;
begin
  if not private.is_owner() then
    raise exception 'Only the owner can move a payment.' using errcode = '42501';
  end if;

  -- Lock the payment so it cannot be voided or moved twice at once.
  select * into v_payment
  from public.payments p
  where p.id = p_payment_id
  for update;

  if not found then
    raise exception 'Payment not found.';
  end if;
  if v_payment.status <> 'posted' then
    raise exception 'Only a posted payment can be moved.';
  end if;
  if p_to_admission_id is null or p_to_admission_id = v_payment.admission_id then
    raise exception 'Choose a different admission.';
  end if;

  select a.status into v_target_status
  from public.admissions a
  where a.id = p_to_admission_id
  for update;

  if not found then
    raise exception 'Admission not found.';
  end if;
  if v_target_status = 'cancelled' then
    raise exception 'This admission is cancelled. Payments cannot be moved to it.';
  end if;

  perform set_config('aiou.moving_payment', 'on', true);

  -- Only admission_id changes; the guard lets exactly that through.
  update public.payments
     set admission_id = p_to_admission_id
   where id = p_payment_id
  returning * into v_payment;

  -- Re-allocate the same amount on the target admission, oldest unpaid first.
  delete from public.payment_allocations where payment_id = p_payment_id;

  v_left := v_payment.amount;
  for r in
    select b.fee_item_id, b.remaining
    from public.fee_item_balances b
    where b.admission_id = p_to_admission_id and b.remaining > 0
    order by (b.kind = 'semester'), b.semester_number, b.created_at
  loop
    exit when v_left <= 0;
    v_take := least(r.remaining, v_left);
    insert into public.payment_allocations (payment_id, fee_item_id, amount)
    values (p_payment_id, r.fee_item_id, v_take);
    v_left := v_left - v_take;
  end loop;

  perform set_config('aiou.moving_payment', '', true);

  return v_payment;
end;
$$;

revoke all on function public.move_payment(uuid, uuid) from public, anon, authenticated;
grant execute on function public.move_payment(uuid, uuid) to authenticated;

-- 3. Done --------------------------------------------------------------------
insert into public.app_migrations (version) values ('0014_payment_moves');

commit;
