-- 0028_storage_status.sql
-- Lets the owner see how much file storage is used and how much is left.
--   * settings.storage_limit_mb: the size of the storage plan, set by the owner (Supabase free is 1 GB).
--   * public.storage_status(): owner only. Adds up the stored files (documents, payment proofs and
--     AIOU proofs) and reads the database size. It returns numbers only, never file names.

begin;

alter table public.settings
  add column storage_limit_mb integer not null default 1024
    check (storage_limit_mb between 50 and 10485760);

create or replace function public.storage_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_files_bytes bigint;
  v_files_count bigint;
  v_limit_mb integer;
begin
  if not private.is_owner() then
    raise exception 'Only the owner can see storage.' using errcode = '42501';
  end if;

  select coalesce(sum(coalesce((o.metadata ->> 'size')::bigint, 0)), 0), count(*)
    into v_files_bytes, v_files_count
    from storage.objects o
   where o.bucket_id in ('documents', 'payment-proofs', 'aiou-proofs');

  select s.storage_limit_mb into v_limit_mb from public.settings s where s.id;

  return jsonb_build_object(
    'files_bytes', v_files_bytes,
    'files_count', v_files_count,
    'db_bytes', pg_database_size(current_database()),
    'limit_bytes', coalesce(v_limit_mb, 1024)::bigint * 1024 * 1024
  );
end;
$$;

revoke all on function public.storage_status() from public, anon, authenticated;
grant execute on function public.storage_status() to authenticated;

insert into public.app_migrations (version) values ('0028_storage_status');

commit;
