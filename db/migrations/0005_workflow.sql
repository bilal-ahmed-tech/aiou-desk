-- AIOU Desk, migration 0005: workflow, objections, extra fees, refunds, income and expenses
-- Run ONCE in Supabase Dashboard -> SQL Editor, after 0001 to 0004.

begin;

-- 1. Helpers --------------------------------------------------------------
-- The current session by today's date in Pakistan: Jan-Jun = spring, Jul-Dec = autumn.
create or replace function private.current_session()
returns text
language sql
stable
set search_path = ''
as $$
  select extract(year from x.d)::integer::text
         || '-' || case when extract(month from x.d) <= 6 then 'spring' else 'autumn' end
  from (select (now() at time zone 'Asia/Karachi')::date as d) x
$$;

create or replace function private.forbid_delete()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Records are never deleted.';
end;
$$;

-- For money records: only void them, never edit or delete.
create or replace function private.guard_void_only()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  allowed text[] := array['status', 'void_reason', 'voided_by', 'voided_at'];
begin
  if tg_op = 'DELETE' then
    raise exception 'Records are never deleted. Void the entry instead.';
  end if;
  if old.status = 'voided' then
    raise exception 'A voided record cannot be changed.';
  end if;
  if (to_jsonb(new) - allowed) is distinct from (to_jsonb(old) - allowed) then
    raise exception 'A record cannot be edited. Void it and enter a new one.';
  end if;
  return new;
end;
$$;

-- Spends any payment money that is not yet allocated on fees that are still unpaid.
create or replace function private.allocate_credit(p_admission_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  pay record;
  item record;
  v_left integer;
  v_take integer;
begin
  for pay in
    select
      p.id,
      p.amount - coalesce(
        (select sum(pa.amount) from public.payment_allocations pa where pa.payment_id = p.id), 0
      ) as leftover
    from public.payments p
    where p.admission_id = p_admission_id and p.status = 'posted'
    order by p.paid_on, p.receipt_seq
  loop
    v_left := pay.leftover;
    continue when v_left <= 0;

    for item in
      select b.fee_item_id, b.remaining
      from public.fee_item_balances b
      where b.admission_id = p_admission_id and b.remaining > 0
      order by (b.kind = 'semester'), b.semester_number, b.created_at
    loop
      exit when v_left <= 0;
      continue when exists (
        select 1 from public.payment_allocations pa
        where pa.payment_id = pay.id and pa.fee_item_id = item.fee_item_id
      );
      v_take := least(item.remaining, v_left);
      insert into public.payment_allocations (payment_id, fee_item_id, amount)
      values (pay.id, item.fee_item_id, v_take);
      v_left := v_left - v_take;
    end loop;
  end loop;
end;
$$;
revoke all on function private.allocate_credit(uuid) from public;

-- 2. Objections -----------------------------------------------------------
create table public.objections (
  id uuid primary key default gen_random_uuid(),
  admission_id uuid not null references public.admissions (id) on delete restrict,
  objected_on date not null,
  note text not null check (length(btrim(note)) > 0),
  previous_status public.admission_status not null,
  resolved_at timestamptz,
  resolved_by uuid references auth.users (id) on delete set null,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index objections_admission_idx on public.objections (admission_id);
create index objections_open_idx on public.objections (admission_id) where resolved_at is null;

-- 3. Money returned to a student -------------------------------------------
create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  admission_id uuid not null references public.admissions (id) on delete restrict,
  amount integer not null check (amount > 0),
  returned_on date not null,
  method public.payment_method not null,
  note text,
  status public.payment_status not null default 'posted',
  void_reason text,
  voided_by uuid references auth.users (id) on delete set null,
  voided_at timestamptz,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint refunds_void_ok check
    ((status = 'voided') = (void_reason is not null and voided_at is not null))
);
create index refunds_admission_idx on public.refunds (admission_id);
create index refunds_returned_on_idx on public.refunds (returned_on);

-- 4. Other income and expenses ---------------------------------------------
create type public.ledger_kind as enum ('income', 'expense');

create table public.ledger_categories (
  id uuid primary key default gen_random_uuid(),
  kind public.ledger_kind not null,
  name text not null check (length(btrim(name)) > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (kind, name),
  unique (id, kind)
);

insert into public.ledger_categories (kind, name) values
  ('income', 'Other work'),
  ('income', 'Assignments'),
  ('income', 'Printing'),
  ('expense', 'Rent'),
  ('expense', 'Internet'),
  ('expense', 'Electricity'),
  ('expense', 'Printing'),
  ('expense', 'Travel'),
  ('expense', 'Staff'),
  ('expense', 'Other');

create table public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  kind public.ledger_kind not null,
  category_id uuid not null,
  amount integer not null check (amount > 0),
  entry_date date not null,
  note text,
  status public.payment_status not null default 'posted',
  void_reason text,
  voided_by uuid references auth.users (id) on delete set null,
  voided_at timestamptz,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (category_id, kind) references public.ledger_categories (id, kind),
  constraint ledger_void_ok check
    ((status = 'voided') = (void_reason is not null and voided_at is not null))
);
create index ledger_entries_date_idx on public.ledger_entries (entry_date);

-- 5. Triggers -------------------------------------------------------------
create trigger objections_a_no_delete before delete on public.objections
  for each row execute function private.forbid_delete();
create trigger objections_audit after insert or update or delete on public.objections
  for each row execute function private.log_change();

create trigger refunds_a_guard before update or delete on public.refunds
  for each row execute function private.guard_void_only();
create trigger refunds_audit after insert or update or delete on public.refunds
  for each row execute function private.log_change();

create trigger ledger_entries_a_guard before update or delete on public.ledger_entries
  for each row execute function private.guard_void_only();
create trigger ledger_entries_audit after insert or update or delete on public.ledger_entries
  for each row execute function private.log_change();

create trigger ledger_categories_a_no_delete before delete on public.ledger_categories
  for each row execute function private.forbid_delete();
create trigger ledger_categories_b_updated_at before update on public.ledger_categories
  for each row execute function private.set_updated_at();
create trigger ledger_categories_audit after insert or update or delete on public.ledger_categories
  for each row execute function private.log_change();

-- 6. Functions the app calls ----------------------------------------------
-- Moves an admission to a new status.
create or replace function public.set_admission_status(
  p_admission_id uuid,
  p_status public.admission_status,
  p_cancel_reason public.cancel_reason default null,
  p_cancel_note text default null
)
returns public.admissions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_adm public.admissions;
  v_today date := (now() at time zone 'Asia/Karachi')::date;
begin
  if not private.is_staff() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;

  select * into v_adm from public.admissions a where a.id = p_admission_id for update;
  if not found then
    raise exception 'Admission not found.';
  end if;

  if p_status = 'objection' then
    raise exception 'Use "Add objection" to record an objection.';
  end if;
  if v_adm.status = p_status then
    return v_adm;
  end if;
  if v_adm.status = 'cancelled' and not private.is_owner() then
    raise exception 'Only the owner can reopen a cancelled admission.' using errcode = '42501';
  end if;
  if p_status = 'cancelled' and p_cancel_reason is null then
    raise exception 'Choose a reason for cancelling.';
  end if;
  if p_status <> 'cancelled' and exists (
    select 1 from public.objections o
    where o.admission_id = p_admission_id and o.resolved_at is null
  ) then
    raise exception 'Resolve the open objections first.';
  end if;

  update public.admissions a
     set status = p_status,
         cancel_reason = case when p_status = 'cancelled' then p_cancel_reason end,
         cancel_note = case when p_status = 'cancelled' then nullif(btrim(p_cancel_note), '') end,
         confirmed_on = case when p_status = 'confirmed'
                             then coalesce(a.confirmed_on, v_today) else a.confirmed_on end
   where a.id = p_admission_id
  returning * into v_adm;

  return v_adm;
end;
$$;

-- Records an AIOU objection and sets the admission to Objection.
create or replace function public.add_objection(
  p_admission_id uuid,
  p_note text,
  p_objected_on date default null
)
returns public.objections
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_adm public.admissions;
  v_prev public.admission_status;
  v_obj public.objections;
  v_today date := (now() at time zone 'Asia/Karachi')::date;
begin
  if not private.is_staff() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  if length(btrim(coalesce(p_note, ''))) = 0 then
    raise exception 'Write a short note about the objection.';
  end if;

  select * into v_adm from public.admissions a where a.id = p_admission_id for update;
  if not found then
    raise exception 'Admission not found.';
  end if;
  if v_adm.status = 'cancelled' then
    raise exception 'This admission is cancelled.';
  end if;

  if v_adm.status = 'objection' then
    select o.previous_status into v_prev
    from public.objections o
    where o.admission_id = p_admission_id and o.resolved_at is null
    order by o.created_at desc
    limit 1;
  else
    v_prev := v_adm.status;
  end if;
  v_prev := coalesce(v_prev, 'in_process');

  insert into public.objections (admission_id, objected_on, note, previous_status)
  values (p_admission_id, coalesce(p_objected_on, v_today), btrim(p_note), v_prev)
  returning * into v_obj;

  update public.admissions set status = 'objection' where id = p_admission_id;

  return v_obj;
end;
$$;

-- Marks an objection resolved. When the last one is resolved, the admission
-- goes back to the status it had before.
create or replace function public.resolve_objection(p_objection_id uuid)
returns public.objections
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_obj public.objections;
begin
  if not private.is_staff() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;

  select * into v_obj from public.objections o where o.id = p_objection_id for update;
  if not found then
    raise exception 'Objection not found.';
  end if;
  if v_obj.resolved_at is not null then
    raise exception 'This objection is already resolved.';
  end if;

  perform 1 from public.admissions a where a.id = v_obj.admission_id for update;

  update public.objections
     set resolved_at = now(), resolved_by = (select auth.uid())
   where id = p_objection_id
  returning * into v_obj;

  if not exists (
    select 1 from public.objections o
    where o.admission_id = v_obj.admission_id and o.resolved_at is null
  ) then
    update public.admissions
       set status = v_obj.previous_status
     where id = v_obj.admission_id and status = 'objection';
  end if;

  return v_obj;
end;
$$;

-- "Needs check" switch on a confirmed admission.
create or replace function public.set_needs_check(p_admission_id uuid, p_needs_check boolean)
returns public.admissions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_adm public.admissions;
begin
  if not private.is_staff() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;

  select * into v_adm from public.admissions a where a.id = p_admission_id for update;
  if not found then
    raise exception 'Admission not found.';
  end if;
  if v_adm.status <> 'confirmed' then
    raise exception 'Only a confirmed admission can be marked for checking.';
  end if;

  update public.admissions set needs_check = coalesce(p_needs_check, false)
   where id = p_admission_id
  returning * into v_adm;
  return v_adm;
end;
$$;

-- Owner confirms that the admission has been checked.
create or replace function public.mark_checked(p_admission_id uuid)
returns public.admissions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_adm public.admissions;
begin
  if not private.is_owner() then
    raise exception 'Only the owner can mark an admission as checked.' using errcode = '42501';
  end if;

  select * into v_adm from public.admissions a where a.id = p_admission_id for update;
  if not found then
    raise exception 'Admission not found.';
  end if;
  if v_adm.status <> 'confirmed' or not v_adm.needs_check then
    raise exception 'This admission is not waiting for a check.';
  end if;

  update public.admissions
     set checked_by = (select auth.uid()), checked_at = now()
   where id = p_admission_id
  returning * into v_adm;
  return v_adm;
end;
$$;

-- Adds an extra fee (late fee, reappear, short fee, and so on).
-- Enter 0 as the student fee when you pay it yourself.
create or replace function public.add_extra_fee(
  p_admission_id uuid,
  p_description text,
  p_student_fee integer,
  p_aiou_fee integer default null,
  p_due_date date default null
)
returns public.fee_items
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status public.admission_status;
  v_item public.fee_items;
begin
  if not private.is_staff() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  if length(btrim(coalesce(p_description, ''))) = 0 then
    raise exception 'Write what the extra fee is for.';
  end if;
  if p_student_fee is null or p_student_fee < 0 then
    raise exception 'The student fee must be zero or more.';
  end if;
  if p_aiou_fee is not null then
    if not private.is_owner() then
      raise exception 'Only the owner can enter the AIOU fee.' using errcode = '42501';
    end if;
    if p_aiou_fee < 0 then
      raise exception 'The AIOU fee must be zero or more.';
    end if;
  end if;

  select a.status into v_status from public.admissions a where a.id = p_admission_id for update;
  if not found then
    raise exception 'Admission not found.';
  end if;
  if v_status = 'cancelled' then
    raise exception 'This admission is cancelled.';
  end if;

  insert into public.fee_items
    (admission_id, kind, session_code, description, student_fee, due_date)
  values
    (p_admission_id, 'extra', private.current_session(), btrim(p_description),
     p_student_fee, p_due_date)
  returning * into v_item;

  insert into public.semester_costs (fee_item_id, aiou_fee, aiou_fee_confirmed)
  values (v_item.id, p_aiou_fee, p_aiou_fee is not null);

  -- Money the student already paid beyond his fees now covers this fee.
  perform private.allocate_credit(p_admission_id);

  return v_item;
end;
$$;

-- Money returned to the student. Owner only.
create or replace function public.record_refund(
  p_admission_id uuid,
  p_amount integer,
  p_method public.payment_method,
  p_returned_on date default null,
  p_note text default null
)
returns public.refunds
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Asia/Karachi')::date;
  v_date date;
  v_available integer;
  v_refund public.refunds;
begin
  if not private.is_owner() then
    raise exception 'Only the owner can record money returned.' using errcode = '42501';
  end if;
  v_date := coalesce(p_returned_on, v_today);

  if p_amount is null or p_amount <= 0 then
    raise exception 'Amount must be more than zero.';
  end if;
  if p_method = 'other' and length(btrim(coalesce(p_note, ''))) = 0 then
    raise exception 'Write a short note when the method is "Other".';
  end if;
  if v_date > v_today + 1 or v_date < date '2020-01-01' then
    raise exception 'That date is not valid.';
  end if;

  perform 1 from public.admissions a where a.id = p_admission_id for update;
  if not found then
    raise exception 'Admission not found.';
  end if;

  select
    coalesce((select sum(p.amount) from public.payments p
              where p.admission_id = p_admission_id and p.status = 'posted'
                and not p.paid_direct_to_aiou), 0)
    - coalesce((select sum(r.amount) from public.refunds r
                where r.admission_id = p_admission_id and r.status = 'posted'), 0)
  into v_available;

  if p_amount > v_available then
    raise exception 'You can return at most % (what was received and not yet returned).', v_available;
  end if;

  insert into public.refunds (admission_id, amount, returned_on, method, note, created_by)
  values (p_admission_id, p_amount, v_date, p_method, nullif(btrim(p_note), ''), (select auth.uid()))
  returning * into v_refund;

  return v_refund;
end;
$$;

create or replace function public.void_refund(p_refund_id uuid, p_reason text)
returns public.refunds
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_refund public.refunds;
begin
  if not private.is_owner() then
    raise exception 'Only the owner can void this.' using errcode = '42501';
  end if;
  if length(btrim(coalesce(p_reason, ''))) < 3 then
    raise exception 'Give a reason for voiding this entry.';
  end if;

  update public.refunds
     set status = 'voided', void_reason = btrim(p_reason),
         voided_by = (select auth.uid()), voided_at = now()
   where id = p_refund_id and status = 'posted'
  returning * into v_refund;

  if not found then
    raise exception 'Entry not found, or it is already voided.';
  end if;
  return v_refund;
end;
$$;

-- Other income or an expense.
create or replace function public.add_ledger_entry(
  p_kind public.ledger_kind,
  p_category_id uuid,
  p_amount integer,
  p_entry_date date default null,
  p_note text default null
)
returns public.ledger_entries
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Asia/Karachi')::date;
  v_date date;
  v_entry public.ledger_entries;
begin
  if not private.is_staff() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  v_date := coalesce(p_entry_date, v_today);

  if p_amount is null or p_amount <= 0 then
    raise exception 'Amount must be more than zero.';
  end if;
  if v_date > v_today + 1 or v_date < date '2020-01-01' then
    raise exception 'That date is not valid.';
  end if;
  if not exists (
    select 1 from public.ledger_categories c
    where c.id = p_category_id and c.kind = p_kind and c.is_active
  ) then
    raise exception 'Choose a category that matches (income or expense).';
  end if;

  insert into public.ledger_entries (kind, category_id, amount, entry_date, note, created_by)
  values (p_kind, p_category_id, p_amount, v_date, nullif(btrim(p_note), ''), (select auth.uid()))
  returning * into v_entry;

  return v_entry;
end;
$$;

create or replace function public.void_ledger_entry(p_entry_id uuid, p_reason text)
returns public.ledger_entries
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry public.ledger_entries;
begin
  if not private.is_owner() then
    raise exception 'Only the owner can void this.' using errcode = '42501';
  end if;
  if length(btrim(coalesce(p_reason, ''))) < 3 then
    raise exception 'Give a reason for voiding this entry.';
  end if;

  update public.ledger_entries
     set status = 'voided', void_reason = btrim(p_reason),
         voided_by = (select auth.uid()), voided_at = now()
   where id = p_entry_id and status = 'posted'
  returning * into v_entry;

  if not found then
    raise exception 'Entry not found, or it is already voided.';
  end if;
  return v_entry;
end;
$$;

-- 7. Function grants ------------------------------------------------------
revoke all on function public.set_admission_status(uuid, public.admission_status, public.cancel_reason, text) from public, anon, authenticated;
revoke all on function public.add_objection(uuid, text, date) from public, anon, authenticated;
revoke all on function public.resolve_objection(uuid) from public, anon, authenticated;
revoke all on function public.set_needs_check(uuid, boolean) from public, anon, authenticated;
revoke all on function public.mark_checked(uuid) from public, anon, authenticated;
revoke all on function public.add_extra_fee(uuid, text, integer, integer, date) from public, anon, authenticated;
revoke all on function public.record_refund(uuid, integer, public.payment_method, date, text) from public, anon, authenticated;
revoke all on function public.void_refund(uuid, text) from public, anon, authenticated;
revoke all on function public.add_ledger_entry(public.ledger_kind, uuid, integer, date, text) from public, anon, authenticated;
revoke all on function public.void_ledger_entry(uuid, text) from public, anon, authenticated;

grant execute on function public.set_admission_status(uuid, public.admission_status, public.cancel_reason, text) to authenticated;
grant execute on function public.add_objection(uuid, text, date) to authenticated;
grant execute on function public.resolve_objection(uuid) to authenticated;
grant execute on function public.set_needs_check(uuid, boolean) to authenticated;
grant execute on function public.mark_checked(uuid) to authenticated;
grant execute on function public.add_extra_fee(uuid, text, integer, integer, date) to authenticated;
grant execute on function public.record_refund(uuid, integer, public.payment_method, date, text) to authenticated;
grant execute on function public.void_refund(uuid, text) to authenticated;
grant execute on function public.add_ledger_entry(public.ledger_kind, uuid, integer, date, text) to authenticated;
grant execute on function public.void_ledger_entry(uuid, text) to authenticated;

-- 8. Security: grants and row level security ------------------------------
alter table public.objections enable row level security;
revoke all on table public.objections from anon, authenticated;
grant select on table public.objections to authenticated;
create policy objections_select on public.objections
  for select to authenticated using ((select private.is_staff()));

alter table public.refunds enable row level security;
revoke all on table public.refunds from anon, authenticated;
grant select on table public.refunds to authenticated;
create policy refunds_select on public.refunds
  for select to authenticated using ((select private.is_staff()));

alter table public.ledger_entries enable row level security;
revoke all on table public.ledger_entries from anon, authenticated;
grant select on table public.ledger_entries to authenticated;
create policy ledger_entries_select on public.ledger_entries
  for select to authenticated using ((select private.is_staff()));

alter table public.ledger_categories enable row level security;
revoke all on table public.ledger_categories from anon, authenticated;
grant select, insert, update on table public.ledger_categories to authenticated;
create policy ledger_categories_select on public.ledger_categories
  for select to authenticated using ((select private.is_staff()));
create policy ledger_categories_insert on public.ledger_categories
  for insert to authenticated with check ((select private.is_owner()));
create policy ledger_categories_update on public.ledger_categories
  for update to authenticated
  using ((select private.is_owner())) with check ((select private.is_owner()));

-- 9. Done -----------------------------------------------------------------
insert into public.app_migrations (version) values ('0005_workflow');

commit;
