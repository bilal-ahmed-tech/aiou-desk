-- AIOU Desk, migration 0002: students, admissions, fee items
-- Run ONCE in Supabase Dashboard -> SQL Editor, after 0001.

begin;

-- 1. Types ----------------------------------------------------------------
create domain public.session_code as text
  check (value ~ '^[0-9]{4}-(spring|autumn)$');

create type public.delivery_mode as enum ('odl', 'face_to_face');
create type public.whatsapp_mode as enum ('same_as_phone', 'different', 'none');
create type public.admission_status as enum
  ('advance', 'in_process', 'objection', 'confirmed', 'cancelled');
create type public.cancel_reason as enum
  ('rejected_by_aiou', 'student_left', 'changed_programme', 'other');
create type public.fee_item_kind as enum ('semester', 'extra');

-- 2. Shared functions -----------------------------------------------------
-- Sort order of a session: spring comes before autumn of the same year.
create or replace function private.session_rank(code text)
returns integer
language sql
immutable
strict
set search_path = ''
as $$
  select split_part(code, '-', 1)::integer * 2
         + case split_part(code, '-', 2) when 'spring' then 0 else 1 end
$$;

create or replace function private.assistant_can_see_commission()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select s.assistant_can_see_commission from public.settings s where s.id),
    false
  )
$$;

revoke all on function private.session_rank(text) from public;
revoke all on function private.assistant_can_see_commission() from public;
grant execute on function private.session_rank(text) to authenticated;
grant execute on function private.assistant_can_see_commission() to authenticated;

create or replace function private.bump_version()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.version := old.version + 1;
  return new;
end;
$$;

create or replace function private.keep_creation_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.created_by := old.created_by;
  new.created_at := old.created_at;
  return new;
end;
$$;

-- Audit log now supports tables whose key column is not called "id".
create or replace function private.log_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  key_col text := coalesce(tg_argv[0], 'id');
  row_id text;
begin
  if tg_op = 'INSERT' then
    row_id := to_jsonb(new) ->> key_col;
    insert into public.audit_log (actor_id, table_name, record_id, action, new_row)
    values ((select auth.uid()), tg_table_name, row_id, 'insert', to_jsonb(new));
    return new;
  elsif tg_op = 'UPDATE' then
    row_id := to_jsonb(new) ->> key_col;
    insert into public.audit_log (actor_id, table_name, record_id, action, old_row, new_row)
    values ((select auth.uid()), tg_table_name, row_id, 'update', to_jsonb(old), to_jsonb(new));
    return new;
  else
    row_id := to_jsonb(old) ->> key_col;
    insert into public.audit_log (actor_id, table_name, record_id, action, old_row)
    values ((select auth.uid()), tg_table_name, row_id, 'delete', to_jsonb(old));
    return old;
  end if;
end;
$$;

-- 3. Students -------------------------------------------------------------
create table public.students (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (length(btrim(full_name)) > 0),
  father_name text not null check (length(btrim(father_name)) > 0),
  cnic text not null check (cnic ~ '^[0-9]{13}$'),
  phone text not null check (phone ~ '^\+?[0-9]{10,15}$'),
  whatsapp_mode public.whatsapp_mode not null default 'same_as_phone',
  whatsapp_number text check (whatsapp_number ~ '^\+?[0-9]{10,15}$'),
  email text check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  district_code text,
  address text,
  notes text,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version integer not null default 1,
  constraint students_whatsapp_ok check
    ((whatsapp_mode = 'different') = (whatsapp_number is not null))
);
create unique index students_cnic_key on public.students (cnic);
create index students_phone_idx on public.students (phone);

-- 4. Admissions -----------------------------------------------------------
create table public.admissions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete restrict,
  programme_code text not null,
  programme_name text not null,
  delivery_mode public.delivery_mode not null default 'odl',
  campus_code text,
  start_session public.session_code not null,
  semester_count integer not null check (semester_count between 1 and 12),
  status public.admission_status not null default 'in_process',
  cancel_reason public.cancel_reason,
  cancel_note text,
  discount_type text check (discount_type in ('fixed', 'percent')),
  discount_value integer not null default 0 check (discount_value >= 0),
  aiou_student_id text,
  needs_check boolean not null default false,
  checked_by uuid references auth.users (id) on delete set null,
  checked_at timestamptz,
  submitted_on date,
  confirmed_on date,
  notes text,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version integer not null default 1,
  constraint admissions_campus_ok check
    ((delivery_mode = 'face_to_face') = (campus_code is not null)),
  constraint admissions_cancel_ok check
    ((status = 'cancelled') = (cancel_reason is not null)),
  constraint admissions_checked_ok check
    ((checked_at is null) = (checked_by is null)),
  constraint admissions_discount_ok check (
    (discount_type is null and discount_value = 0)
    or (discount_type = 'fixed' and discount_value > 0)
    or (discount_type = 'percent' and discount_value between 1 and 100)
  )
);
create index admissions_student_idx on public.admissions (student_id);
create index admissions_status_idx on public.admissions (status);
create index admissions_session_idx on public.admissions (start_session);
create unique index admissions_one_active_per_programme
  on public.admissions (student_id, programme_code, start_session)
  where status <> 'cancelled';

-- 5. Fee items: one row per semester, plus extra fees ---------------------
create table public.fee_items (
  id uuid primary key default gen_random_uuid(),
  admission_id uuid not null references public.admissions (id) on delete restrict,
  kind public.fee_item_kind not null default 'semester',
  semester_number integer check (semester_number > 0),
  session_code public.session_code,
  description text not null check (length(btrim(description)) > 0),
  student_fee integer not null check (student_fee >= 0),
  due_date date,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version integer not null default 1,
  constraint fee_items_semester_ok check
    ((kind = 'semester') = (semester_number is not null))
);
create index fee_items_admission_idx on public.fee_items (admission_id);
create unique index fee_items_semester_key
  on public.fee_items (admission_id, semester_number)
  where kind = 'semester';

-- 6. AIOU cost per fee item (owner-only) ----------------------------------
create table public.semester_costs (
  fee_item_id uuid primary key references public.fee_items (id) on delete restrict,
  aiou_fee integer not null check (aiou_fee >= 0),
  aiou_paid_on date,
  aiou_challan_no text,
  aiou_proof_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version integer not null default 1
);

-- 7. Guards: who may change what after creation ---------------------------
-- A null auth.uid() means the SQL editor or server code using the secret key,
-- which is allowed through on purpose.
create or replace function private.guard_admission_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and not private.is_owner() then
    if new.discount_type is distinct from old.discount_type
       or new.discount_value is distinct from old.discount_value
       or new.checked_by is distinct from old.checked_by
       or new.checked_at is distinct from old.checked_at then
      raise exception 'Only the owner can change the discount or the checked status.';
    end if;
  end if;
  return new;
end;
$$;

create or replace function private.guard_fee_item_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and not private.is_owner() then
    if new.student_fee is distinct from old.student_fee
       or new.kind is distinct from old.kind
       or new.semester_number is distinct from old.semester_number
       or new.admission_id is distinct from old.admission_id then
      raise exception 'Only the owner can change a fee.';
    end if;
  end if;
  return new;
end;
$$;

-- 8. Triggers -------------------------------------------------------------
create trigger students_a_bump_version before update on public.students
  for each row execute function private.bump_version();
create trigger students_b_keep_creation before update on public.students
  for each row execute function private.keep_creation_fields();
create trigger students_c_updated_at before update on public.students
  for each row execute function private.set_updated_at();
create trigger students_audit after insert or update or delete on public.students
  for each row execute function private.log_change();

create trigger admissions_a_guard before update on public.admissions
  for each row execute function private.guard_admission_changes();
create trigger admissions_b_bump_version before update on public.admissions
  for each row execute function private.bump_version();
create trigger admissions_c_keep_creation before update on public.admissions
  for each row execute function private.keep_creation_fields();
create trigger admissions_d_updated_at before update on public.admissions
  for each row execute function private.set_updated_at();
create trigger admissions_audit after insert or update or delete on public.admissions
  for each row execute function private.log_change();

create trigger fee_items_a_guard before update on public.fee_items
  for each row execute function private.guard_fee_item_changes();
create trigger fee_items_b_bump_version before update on public.fee_items
  for each row execute function private.bump_version();
create trigger fee_items_c_keep_creation before update on public.fee_items
  for each row execute function private.keep_creation_fields();
create trigger fee_items_d_updated_at before update on public.fee_items
  for each row execute function private.set_updated_at();
create trigger fee_items_audit after insert or update or delete on public.fee_items
  for each row execute function private.log_change();

create trigger semester_costs_a_bump_version before update on public.semester_costs
  for each row execute function private.bump_version();
create trigger semester_costs_b_updated_at before update on public.semester_costs
  for each row execute function private.set_updated_at();
create trigger semester_costs_audit after insert or update or delete on public.semester_costs
  for each row execute function private.log_change('fee_item_id');

-- 9. Security: grants and row level security ------------------------------
alter table public.students enable row level security;
revoke all on table public.students from anon, authenticated;
grant select, insert, update on table public.students to authenticated;

create policy students_select on public.students
  for select to authenticated using ((select private.is_staff()));
create policy students_insert on public.students
  for insert to authenticated
  with check ((select private.is_staff()) and created_by = (select auth.uid()));
create policy students_update on public.students
  for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));

alter table public.admissions enable row level security;
revoke all on table public.admissions from anon, authenticated;
grant select, insert, update on table public.admissions to authenticated;

create policy admissions_select on public.admissions
  for select to authenticated using ((select private.is_staff()));
create policy admissions_insert on public.admissions
  for insert to authenticated
  with check ((select private.is_staff()) and created_by = (select auth.uid()));
create policy admissions_update on public.admissions
  for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));

alter table public.fee_items enable row level security;
revoke all on table public.fee_items from anon, authenticated;
grant select, insert, update on table public.fee_items to authenticated;

create policy fee_items_select on public.fee_items
  for select to authenticated using ((select private.is_staff()));
create policy fee_items_insert on public.fee_items
  for insert to authenticated
  with check ((select private.is_staff()) and created_by = (select auth.uid()));
create policy fee_items_update on public.fee_items
  for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));

-- Costs: staff can ADD a cost row (write-only), but only the owner can read
-- or change it. The owner can let assistants read it in Settings.
-- When inserting as an assistant, do not ask for the row back (no .select()).
alter table public.semester_costs enable row level security;
revoke all on table public.semester_costs from anon, authenticated;
grant select, insert, update on table public.semester_costs to authenticated;

create policy semester_costs_select on public.semester_costs
  for select to authenticated
  using (
    (select private.is_owner())
    or ((select private.is_staff()) and (select private.assistant_can_see_commission()))
  );
create policy semester_costs_insert on public.semester_costs
  for insert to authenticated
  with check ((select private.is_staff()));
create policy semester_costs_update_owner on public.semester_costs
  for update to authenticated
  using ((select private.is_owner())) with check ((select private.is_owner()));

-- 10. Done ----------------------------------------------------------------
insert into public.app_migrations (version) values ('0002_students_admissions');

commit;
