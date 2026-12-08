-- AIOU Desk, migration 0001: foundation
-- Run ONCE in Supabase Dashboard -> SQL Editor.

begin;

-- 1. Record of which migrations were applied by hand ----------------------
create table public.app_migrations (
  version text primary key,
  applied_at timestamptz not null default now()
);
alter table public.app_migrations enable row level security;
revoke all on table public.app_migrations from anon, authenticated;

-- 2. Private schema for helper functions (not exposed through the API) ----
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- 3. Roles and profiles ---------------------------------------------------
create type public.user_role as enum ('owner', 'assistant');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  phone text,
  role public.user_role not null default 'assistant',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Settings (exactly one row) -------------------------------------------
create table public.settings (
  id boolean primary key default true check (id),
  business_name text not null default 'AIOU Desk',
  teacher_name text not null default '',
  teacher_phone text not null default '',
  assistant_can_see_commission boolean not null default false,
  no_news_days integer not null default 21 check (no_news_days between 1 and 365),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
insert into public.settings (id) values (true);

-- 5. Audit log ------------------------------------------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  actor_id uuid references auth.users (id) on delete set null,
  table_name text not null,
  record_id text not null,
  action text not null check (action in ('insert', 'update', 'delete')),
  old_row jsonb,
  new_row jsonb
);
create index audit_log_record_idx on public.audit_log (table_name, record_id);
create index audit_log_time_idx on public.audit_log (occurred_at desc);

-- 6. Functions ------------------------------------------------------------
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- The signed-in user's role, or null if the user has no active profile.
create or replace function private.app_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.id = (select auth.uid()) and p.is_active
$$;

create or replace function private.is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.app_role() = 'owner', false)
$$;

create or replace function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.app_role() is not null
$$;

revoke all on function private.app_role() from public;
revoke all on function private.is_owner() from public;
revoke all on function private.is_staff() from public;
grant execute on function private.app_role() to authenticated;
grant execute on function private.is_owner() to authenticated;
grant execute on function private.is_staff() to authenticated;

-- Writes every insert, update and delete to the audit log.
create or replace function private.log_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  row_id text;
begin
  if tg_op = 'INSERT' then
    row_id := to_jsonb(new) ->> 'id';
    insert into public.audit_log (actor_id, table_name, record_id, action, new_row)
    values ((select auth.uid()), tg_table_name, row_id, 'insert', to_jsonb(new));
    return new;
  elsif tg_op = 'UPDATE' then
    row_id := to_jsonb(new) ->> 'id';
    insert into public.audit_log (actor_id, table_name, record_id, action, old_row, new_row)
    values ((select auth.uid()), tg_table_name, row_id, 'update', to_jsonb(old), to_jsonb(new));
    return new;
  else
    row_id := to_jsonb(old) ->> 'id';
    insert into public.audit_log (actor_id, table_name, record_id, action, old_row)
    values ((select auth.uid()), tg_table_name, row_id, 'delete', to_jsonb(old));
    return old;
  end if;
end;
$$;

-- Refuses to remove or demote the last active owner.
create or replace function private.protect_last_owner()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  losing_owner boolean := false;
begin
  if old.role = 'owner' and old.is_active then
    if tg_op = 'DELETE' then
      losing_owner := true;
    else
      losing_owner := (new.role <> 'owner' or not new.is_active);
    end if;

    if losing_owner and not exists (
      select 1
      from public.profiles p
      where p.role = 'owner' and p.is_active and p.id <> old.id
    ) then
      raise exception 'There must always be at least one active owner.';
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

-- Creates a profile whenever a new login is created in Supabase Auth.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

-- 7. Triggers -------------------------------------------------------------
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

create trigger settings_set_updated_at
  before update on public.settings
  for each row execute function private.set_updated_at();

create trigger profiles_protect_last_owner
  before update or delete on public.profiles
  for each row execute function private.protect_last_owner();

create trigger profiles_audit
  after insert or update or delete on public.profiles
  for each row execute function private.log_change();

create trigger settings_audit
  after insert or update or delete on public.settings
  for each row execute function private.log_change();

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- 8. Security: grants and row level security ------------------------------
alter table public.profiles enable row level security;
revoke all on table public.profiles from anon, authenticated;
grant select, update on table public.profiles to authenticated;

create policy profiles_select on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_owner()));

create policy profiles_update_owner on public.profiles
  for update to authenticated
  using ((select private.is_owner()))
  with check ((select private.is_owner()));

alter table public.settings enable row level security;
revoke all on table public.settings from anon, authenticated;
grant select, update on table public.settings to authenticated;

create policy settings_select on public.settings
  for select to authenticated
  using ((select private.is_staff()));

create policy settings_update_owner on public.settings
  for update to authenticated
  using ((select private.is_owner()))
  with check ((select private.is_owner()));

alter table public.audit_log enable row level security;
revoke all on table public.audit_log from anon, authenticated;
grant select on table public.audit_log to authenticated;

create policy audit_log_select_owner on public.audit_log
  for select to authenticated
  using ((select private.is_owner()));

-- 9. Done -----------------------------------------------------------------
insert into public.app_migrations (version) values ('0001_foundation');

commit;
