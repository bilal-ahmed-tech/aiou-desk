-- Password reset without email or one-time codes.
--
--  * The owner resets an assistant: the app makes a temporary password and the person must
--    choose their own at the next sign-in. It stops working after 24 hours.
--  * The owner keeps single-use recovery codes on paper. A code plus the owner's email sets a
--    new password. Codes are stored hashed, and wrong guesses are limited and locked out.

alter table public.profiles
  add column must_change_password boolean not null default false,
  add column temp_password_expires_at timestamptz;

-- A person clears their own "must change" flag once they have chosen a new password.
create or replace function public.clear_must_change_password()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.profiles
     set must_change_password = false, temp_password_expires_at = null
   where id = (select auth.uid())
$$;

-- Owner only: marks an assistant as needing a new password and signs them out everywhere.
-- The app then sets the temporary password itself; it is never stored here.
create or replace function public.start_password_reset(p_user uuid, p_hours integer default 24)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role public.user_role;
  v_until timestamptz;
begin
  if not private.is_owner() then
    raise exception 'Only the owner can reset a password.' using errcode = '42501';
  end if;
  select role into v_role from public.profiles where id = p_user;
  if v_role is null then
    raise exception 'That person was not found.' using errcode = 'P0002';
  end if;
  if v_role <> 'assistant' then
    raise exception 'Use your recovery codes to reset an owner password.' using errcode = '42501';
  end if;
  v_until := now() + make_interval(hours => greatest(1, least(coalesce(p_hours, 24), 72)));
  update public.profiles
     set must_change_password = true, temp_password_expires_at = v_until
   where id = p_user;
  delete from auth.sessions where user_id = p_user;
  return v_until;
end;
$$;

-- Recovery codes. No policies: only the functions below can touch these tables.
create table public.owner_recovery_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  code_hash text not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index owner_recovery_codes_user_idx on public.owner_recovery_codes (user_id) where used_at is null;
alter table public.owner_recovery_codes enable row level security;
revoke all on table public.owner_recovery_codes from anon, authenticated;

create table public.recovery_attempts (
  email text primary key,
  failed integer not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.recovery_attempts enable row level security;
revoke all on table public.recovery_attempts from anon, authenticated;

-- How many unused codes the signed-in owner has left.
create or replace function public.my_recovery_codes_left()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case when private.is_owner()
    then (select count(*)::integer from public.owner_recovery_codes
           where user_id = (select auth.uid()) and used_at is null)
    else 0 end
$$;

-- Server only (service role): stores a fresh set and cancels the old one.
create or replace function public.replace_recovery_codes(p_user uuid, p_codes text[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  c text;
begin
  if not exists (select 1 from public.profiles where id = p_user and role = 'owner' and is_active) then
    raise exception 'Only an active owner can have recovery codes.' using errcode = '42501';
  end if;
  delete from public.owner_recovery_codes where user_id = p_user;
  foreach c in array p_codes loop
    insert into public.owner_recovery_codes (user_id, code_hash)
    values (p_user, extensions.crypt(upper(regexp_replace(c, '[^A-Za-z0-9]', '', 'g')), extensions.gen_salt('bf', 8)));
  end loop;
  return coalesce(array_length(p_codes, 1), 0);
end;
$$;

-- Server only (service role): checks an email and a code. Five wrong tries lock that email
-- for 15 minutes. An unknown email behaves like a wrong code, so nothing is revealed.
create or replace function public.consume_recovery_code(p_email text, p_code text)
returns table (user_id uuid, status text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(trim(p_email));
  v_code text := upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g'));
  v_user uuid;
  v_locked timestamptz;
  v_row record;
  v_failed integer;
begin
  select a.locked_until into v_locked from public.recovery_attempts a where a.email = v_email;
  if v_locked is not null and v_locked > now() then
    return query select null::uuid, 'locked'::text;
    return;
  end if;

  select p.id into v_user
    from public.profiles p
    join auth.users u on u.id = p.id
   where lower(u.email) = v_email and p.role = 'owner' and p.is_active;

  if v_user is not null then
    for v_row in
      select c.id, c.code_hash from public.owner_recovery_codes c
       where c.user_id = v_user and c.used_at is null
    loop
      if extensions.crypt(v_code, v_row.code_hash) = v_row.code_hash then
        update public.owner_recovery_codes set used_at = now() where id = v_row.id;
        delete from public.recovery_attempts where email = v_email;
        return query select v_user, 'ok'::text;
        return;
      end if;
    end loop;
  else
    perform extensions.crypt(v_code, extensions.gen_salt('bf', 8));
  end if;

  insert into public.recovery_attempts as a (email, failed, updated_at)
  values (v_email, 1, now())
  on conflict (email) do update set failed = a.failed + 1, updated_at = now()
  returning a.failed into v_failed;
  if v_failed >= 5 then
    update public.recovery_attempts set failed = 0, locked_until = now() + interval '15 minutes' where email = v_email;
  end if;
  return query select null::uuid, 'bad'::text;
end;
$$;

-- Server only (service role): signs a person out of every device.
create or replace function public.revoke_user_sessions(p_user uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.sessions where user_id = p_user
$$;

revoke all on function public.clear_must_change_password() from public, anon;
grant execute on function public.clear_must_change_password() to authenticated;
revoke all on function public.start_password_reset(uuid, integer) from public, anon;
grant execute on function public.start_password_reset(uuid, integer) to authenticated;
revoke all on function public.my_recovery_codes_left() from public, anon;
grant execute on function public.my_recovery_codes_left() to authenticated;
revoke all on function public.replace_recovery_codes(uuid, text[]) from public, anon, authenticated;
grant execute on function public.replace_recovery_codes(uuid, text[]) to service_role;
revoke all on function public.consume_recovery_code(text, text) from public, anon, authenticated;
grant execute on function public.consume_recovery_code(text, text) to service_role;
revoke all on function public.revoke_user_sessions(uuid) from public, anon, authenticated;
grant execute on function public.revoke_user_sessions(uuid) to service_role;

insert into public.app_migrations (version) values ('0023_password_reset');
