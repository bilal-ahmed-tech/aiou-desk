-- AIOU Desk, migration 0006: documents, file storage, saved vouchers, backup log
-- Run ONCE in Supabase Dashboard -> SQL Editor, after 0001 to 0005.

begin;

-- 1. Private storage buckets ------------------------------------------------
--   documents      student photo, CNIC, certificates       (staff)
--   payment-proofs payment screenshots                     (staff)
--   aiou-proofs    AIOU challan screenshots, show AIOU fee (owner only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('documents', 'documents', false, 5242880,
   array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('payment-proofs', 'payment-proofs', false, 5242880,
   array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('aiou-proofs', 'aiou-proofs', false, 5242880,
   array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

-- Files can be added and read, never overwritten or deleted through the API.
create policy storage_staff_read on storage.objects
  for select to authenticated
  using (bucket_id in ('documents', 'payment-proofs') and (select private.is_staff()));
create policy storage_staff_add on storage.objects
  for insert to authenticated
  with check (bucket_id in ('documents', 'payment-proofs') and (select private.is_staff()));

create policy storage_aiou_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'aiou-proofs'
    and (
      (select private.is_owner())
      or ((select private.is_staff()) and (select private.assistant_can_see_commission()))
    )
  );
create policy storage_aiou_add on storage.objects
  for insert to authenticated
  with check (bucket_id = 'aiou-proofs' and (select private.is_owner()));

-- 2. Student documents ------------------------------------------------------
create type public.document_category as enum
  ('photo', 'student_cnic', 'father_cnic', 'certificate', 'other');

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete restrict,
  category public.document_category not null,
  other_name text,
  storage_path text not null unique,
  original_name text,
  mime_type text not null
    check (mime_type in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 5242880),
  replaced_at timestamptz,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint documents_other_name_ok check
    ((category = 'other') = (other_name is not null))
);
create index documents_student_idx on public.documents (student_id) where replaced_at is null;

-- Adds a document. An earlier current file of the same kind is kept and
-- marked as replaced.
create or replace function public.add_document(
  p_student_id uuid,
  p_category public.document_category,
  p_storage_path text,
  p_mime_type text,
  p_size_bytes integer,
  p_original_name text default null,
  p_other_name text default null
)
returns public.documents
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := nullif(btrim(p_other_name), '');
  v_doc public.documents;
begin
  if not private.is_staff() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  perform 1 from public.students s where s.id = p_student_id;
  if not found then
    raise exception 'Student not found.';
  end if;
  if p_mime_type is null
     or p_mime_type not in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf') then
    raise exception 'Only JPG, PNG, WebP or PDF files are allowed.';
  end if;
  if p_size_bytes is null or p_size_bytes <= 0 or p_size_bytes > 5242880 then
    raise exception 'The file must be 5 MB or smaller.';
  end if;
  if p_category = 'other' and v_name is null then
    raise exception 'Type a short name for this document, for example "Domicile".';
  end if;
  if p_category <> 'other' then
    v_name := null;
  end if;
  if p_storage_path is null
     or p_storage_path not like 'students/' || p_student_id::text || '/%' then
    raise exception 'The file path does not belong to this student.';
  end if;

  update public.documents d
     set replaced_at = now()
   where d.student_id = p_student_id
     and d.category = p_category
     and d.other_name is not distinct from v_name
     and d.replaced_at is null;

  insert into public.documents
    (student_id, category, other_name, storage_path, original_name, mime_type, size_bytes)
  values
    (p_student_id, p_category, v_name, p_storage_path, nullif(btrim(p_original_name), ''),
     p_mime_type, p_size_bytes)
  returning * into v_doc;

  return v_doc;
end;
$$;

create or replace function private.guard_document_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Documents are never deleted. Replace the file instead.';
  end if;
  if to_jsonb(new) - 'replaced_at' is distinct from to_jsonb(old) - 'replaced_at' then
    raise exception 'A document record cannot be edited.';
  end if;
  return new;
end;
$$;

create trigger documents_a_guard before update or delete on public.documents
  for each row execute function private.guard_document_changes();
create trigger documents_audit after insert or update or delete on public.documents
  for each row execute function private.log_change();

-- 3. Saved vouchers ---------------------------------------------------------
-- A printed voucher is stored exactly as it was printed. Printing a receipt
-- again returns the same record with a higher print_count, so the app can
-- show "Duplicate copy".
create type public.voucher_kind as enum ('receipt', 'statement', 'fee_voucher');
create type public.voucher_copy as enum ('student', 'office');

create table public.voucher_snapshots (
  id uuid primary key default gen_random_uuid(),
  admission_id uuid not null references public.admissions (id) on delete restrict,
  payment_id uuid references public.payments (id) on delete restrict,
  kind public.voucher_kind not null,
  copy public.voucher_copy not null,
  payload jsonb not null,
  print_count integer not null default 1 check (print_count >= 1),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint voucher_receipt_has_payment check ((kind = 'receipt') = (payment_id is not null))
);
create index voucher_snapshots_admission_idx on public.voucher_snapshots (admission_id);
create unique index voucher_snapshots_receipt_key
  on public.voucher_snapshots (payment_id, copy) where kind = 'receipt';

create or replace function public.save_voucher_snapshot(
  p_admission_id uuid,
  p_kind public.voucher_kind,
  p_copy public.voucher_copy,
  p_payload jsonb,
  p_payment_id uuid default null
)
returns public.voucher_snapshots
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_snap public.voucher_snapshots;
begin
  if not private.is_staff() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'The voucher content is missing.';
  end if;
  if p_kind = 'receipt' and p_payment_id is null then
    raise exception 'A receipt needs a payment.';
  end if;
  if p_payment_id is not null and not exists (
    select 1 from public.payments p
    where p.id = p_payment_id and p.admission_id = p_admission_id
  ) then
    raise exception 'That payment does not belong to this admission.';
  end if;

  if p_kind = 'receipt' then
    update public.voucher_snapshots v
       set print_count = v.print_count + 1
     where v.payment_id = p_payment_id and v.copy = p_copy and v.kind = 'receipt'
    returning * into v_snap;
    if found then
      return v_snap;
    end if;
  end if;

  insert into public.voucher_snapshots (admission_id, payment_id, kind, copy, payload)
  values (p_admission_id, p_payment_id, p_kind, p_copy, p_payload)
  returning * into v_snap;
  return v_snap;
end;
$$;

create or replace function private.guard_voucher_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Saved vouchers are never deleted.';
  end if;
  if to_jsonb(new) - 'print_count' is distinct from to_jsonb(old) - 'print_count' then
    raise exception 'A saved voucher cannot be edited.';
  end if;
  return new;
end;
$$;

create trigger voucher_snapshots_a_guard before update or delete on public.voucher_snapshots
  for each row execute function private.guard_voucher_changes();

-- 4. Backup log -------------------------------------------------------------
-- Written by the server job (using the secret key), read by the owner.
create table public.backup_runs (
  id uuid primary key default gen_random_uuid(),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  status text not null default 'running' check (status in ('running', 'success', 'failed')),
  trigger text not null default 'schedule' check (trigger in ('schedule', 'manual')),
  destinations jsonb not null default '{}'::jsonb,
  row_counts jsonb not null default '{}'::jsonb,
  error text
);
create index backup_runs_started_idx on public.backup_runs (started_at desc);

-- 5. Function grants --------------------------------------------------------
revoke all on function public.add_document(uuid, public.document_category, text, text, integer, text, text)
  from public, anon, authenticated;
grant execute on function public.add_document(uuid, public.document_category, text, text, integer, text, text)
  to authenticated;

revoke all on function public.save_voucher_snapshot(uuid, public.voucher_kind, public.voucher_copy, jsonb, uuid)
  from public, anon, authenticated;
grant execute on function public.save_voucher_snapshot(uuid, public.voucher_kind, public.voucher_copy, jsonb, uuid)
  to authenticated;

-- 6. Security: grants and row level security --------------------------------
alter table public.documents enable row level security;
revoke all on table public.documents from anon, authenticated;
grant select on table public.documents to authenticated;
create policy documents_select on public.documents
  for select to authenticated using ((select private.is_staff()));

alter table public.voucher_snapshots enable row level security;
revoke all on table public.voucher_snapshots from anon, authenticated;
grant select on table public.voucher_snapshots to authenticated;
create policy voucher_snapshots_select on public.voucher_snapshots
  for select to authenticated using ((select private.is_staff()));

alter table public.backup_runs enable row level security;
revoke all on table public.backup_runs from anon, authenticated;
grant select on table public.backup_runs to authenticated;
create policy backup_runs_select_owner on public.backup_runs
  for select to authenticated using ((select private.is_owner()));

-- 7. Done -------------------------------------------------------------------
insert into public.app_migrations (version) values ('0006_documents_storage');

commit;
