-- 0027_check_flow_fixes.sql
-- Three gaps in the "needs a check" flow found by the full-flow test.
--   1. Marking an admission as checked a second time silently replaced who checked it and when.
--      It is now refused, like any other admission that is not waiting for a check.
--   2. Flagging an admission for a check again after it was checked did nothing, because the old
--      "checked" stamp stayed on it, so it never came back to the dashboard. Now the owner's
--      flag or un-flag starts clean. An assistant cannot clear the owner's stamp (the admissions
--      guard forbids it), so an assistant flagging an already-checked admission is told so.
--   3. The admissions list's "Needs a check" filter now matches the dashboard list exactly
--      (flagged and not yet checked). That change is in the app, not here.

begin;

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
  if v_adm.status <> 'confirmed' or not v_adm.needs_check or v_adm.checked_at is not null then
    raise exception 'This admission is not waiting for a check.';
  end if;

  update public.admissions
     set checked_by = (select auth.uid()), checked_at = now()
   where id = p_admission_id
  returning * into v_adm;
  return v_adm;
end;
$$;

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

  -- A flag that is already up, and not yet checked, stays as it is.
  if coalesce(p_needs_check, false) and v_adm.needs_check and v_adm.checked_at is null then
    return v_adm;
  end if;
  -- The owner's "checked" stamp is the owner's to clear.
  if v_adm.checked_at is not null and not private.is_owner() then
    raise exception 'The owner has already checked this admission. Ask the owner to flag it again.';
  end if;

  update public.admissions
     set needs_check = coalesce(p_needs_check, false), checked_by = null, checked_at = null
   where id = p_admission_id
  returning * into v_adm;
  return v_adm;
end;
$$;

insert into public.app_migrations (version) values ('0027_check_flow_fixes');

commit;
