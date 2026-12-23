-- AIOU Desk, migration 0011: when to copy the books into a Google Sheet
-- Run ONCE in Supabase Dashboard -> SQL Editor, after 0001 to 0010.

begin;

alter table public.settings
  add column backup_sheet_id text,
  add column backup_frequency text not null default 'off'
    check (backup_frequency in ('off', 'hourly', 'daily', 'weekly')),
  add column backup_last_synced_at timestamptz,
  add column backup_last_status text;

insert into public.app_migrations (version) values ('0011_backup_sync');

commit;
