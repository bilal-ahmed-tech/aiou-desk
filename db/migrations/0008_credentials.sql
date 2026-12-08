-- AIOU Desk, migration 0008: encrypted passwords (Supabase Vault)
-- Run ONCE in Supabase Dashboard -> SQL Editor, after 0001 to 0007.
--
-- Passwords are stored encrypted in Supabase Vault. Staff can save a password,
-- but only the owner can read one back, and every read is logged.

begin;

do $$
begin
  if to_regclass('vault.decrypted_secrets') is null then
    raise exception
      'Supabase Vault is not enabled. In the dashboard open Database -> Extensions, '
      'enable supabase_vault, then run this file again.';
  end if;
end;
$$;

-- 1. Tables -----------------------------------------------------------------
create table public.student_credentials (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete restrict,
  system text not null check (system in ('lms', 'cms')),
  username text,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, system)
);

-- Which Vault secret belongs to which credential. Nobody can read this
-- through the API.
create table private.credential_secrets (
  credential_id uuid primary key references public.student_credentials (id) on delete cascade,
  secret_id uuid not null
);

-- Who looked at a password, and when. Kept even if the credential is removed.
create table public.credential_reveals (
  id bigint generated always as identity primary key,
  revealed_at timestamptz not null default now(),
  revealed_by uuid references auth.users (id) on delete set null,
  student_id uuid not null,
  system text not null
);
create index credential_reveals_student_idx on public.credential_reveals (student_id);

-- 2. Triggers ---------------------------------------------------------------
create trigger student_credentials_a_updated_at before update on public.student_credentials
  for each row execute function private.set_updated_at();
create trigger student_credentials_audit after insert or update or delete on public.student_credentials
  for each row execute function private.log_change();

create or replace function private.guard_reveal_log()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'The reveal log cannot be changed.';
end;
$$;
create trigger credential_reveals_a_guard before update or delete on public.credential_reveals
  for each row execute function private.guard_reveal_log();

-- 3. Functions the app calls --------------------------------------------------
-- Saves or changes a password. Staff may do this.
create or replace function public.set_credential(
  p_student_id uuid,
  p_system text,
  p_username text,
  p_password text
)
returns public.student_credentials
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cred public.student_credentials;
  v_secret_id uuid;
begin
  if not private.is_staff() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  if p_system not in ('lms', 'cms') then
    raise exception 'The system must be lms or cms.';
  end if;
  if p_password is null or length(p_password) = 0 then
    raise exception 'Enter the password.';
  end if;
  perform 1 from public.students s where s.id = p_student_id;
  if not found then
    raise exception 'Student not found.';
  end if;

  select * into v_cred
  from public.student_credentials c
  where c.student_id = p_student_id and c.system = p_system
  for update;

  if found then
    select cs.secret_id into v_secret_id
    from private.credential_secrets cs where cs.credential_id = v_cred.id;

    perform vault.update_secret(v_secret_id, p_password);

    update public.student_credentials
       set username = nullif(btrim(p_username), '')
     where id = v_cred.id
    returning * into v_cred;
  else
    insert into public.student_credentials (student_id, system, username)
    values (p_student_id, p_system, nullif(btrim(p_username), ''))
    returning * into v_cred;

    v_secret_id := vault.create_secret(
      p_password,
      'aiou_desk:' || p_student_id::text || ':' || p_system,
      'AIOU Desk student password'
    );

    insert into private.credential_secrets (credential_id, secret_id)
    values (v_cred.id, v_secret_id);
  end if;

  return v_cred;
end;
$$;

-- Reads a password back. Owner only, and always logged.
create or replace function public.reveal_credential(p_student_id uuid, p_system text)
returns table (username text, password text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cred public.student_credentials;
  v_password text;
begin
  if not private.is_owner() then
    raise exception 'Only the owner can see a password.' using errcode = '42501';
  end if;

  select * into v_cred
  from public.student_credentials c
  where c.student_id = p_student_id and c.system = p_system;
  if not found then
    raise exception 'No password is saved for this student.';
  end if;

  select ds.decrypted_secret into v_password
  from private.credential_secrets cs
  join vault.decrypted_secrets ds on ds.id = cs.secret_id
  where cs.credential_id = v_cred.id;

  insert into public.credential_reveals (revealed_by, student_id, system)
  values ((select auth.uid()), p_student_id, p_system);

  return query select v_cred.username, v_password;
end;
$$;

-- Removes a saved password. Owner only.
create or replace function public.remove_credential(p_student_id uuid, p_system text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cred public.student_credentials;
  v_secret_id uuid;
begin
  if not private.is_owner() then
    raise exception 'Only the owner can remove a password.' using errcode = '42501';
  end if;

  select * into v_cred
  from public.student_credentials c
  where c.student_id = p_student_id and c.system = p_system
  for update;
  if not found then
    raise exception 'No password is saved for this student.';
  end if;

  select cs.secret_id into v_secret_id
  from private.credential_secrets cs where cs.credential_id = v_cred.id;

  delete from public.student_credentials where id = v_cred.id;
  delete from vault.secrets where id = v_secret_id;
end;
$$;

-- 4. Function grants ----------------------------------------------------------
revoke all on function public.set_credential(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.reveal_credential(uuid, text) from public, anon, authenticated;
revoke all on function public.remove_credential(uuid, text) from public, anon, authenticated;
grant execute on function public.set_credential(uuid, text, text, text) to authenticated;
grant execute on function public.reveal_credential(uuid, text) to authenticated;
grant execute on function public.remove_credential(uuid, text) to authenticated;

-- 5. Security: grants and row level security --------------------------------
revoke all on table private.credential_secrets from public, anon, authenticated;

alter table public.student_credentials enable row level security;
revoke all on table public.student_credentials from anon, authenticated;
grant select on table public.student_credentials to authenticated;
create policy student_credentials_select on public.student_credentials
  for select to authenticated using ((select private.is_staff()));

alter table public.credential_reveals enable row level security;
revoke all on table public.credential_reveals from anon, authenticated;
grant select on table public.credential_reveals to authenticated;
create policy credential_reveals_select_owner on public.credential_reveals
  for select to authenticated using ((select private.is_owner()));

-- 6. Done -----------------------------------------------------------------------
insert into public.app_migrations (version) values ('0008_credentials');

commit;
