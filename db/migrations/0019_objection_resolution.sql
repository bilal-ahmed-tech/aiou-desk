-- 0019: an objection is closed with a note, so it never stays open forever.
--   resolution: 'fixed'     the problem was sorted out
--               'not_fixed' it cannot be fixed; the office closes it anyway
-- The note is required either way. The admission goes back to the status it had
-- before the objection once no other objection is open.
begin;

alter table public.objections
  add column resolution text check (resolution in ('fixed', 'not_fixed')),
  add column resolution_note text;

drop function if exists public.resolve_objection(uuid);

create or replace function public.resolve_objection(
  p_objection_id uuid,
  p_resolution text,
  p_note text
)
returns public.objections
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_obj public.objections;
  v_note text := btrim(coalesce(p_note, ''));
begin
  if not private.is_staff() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  if p_resolution is null or p_resolution not in ('fixed', 'not_fixed') then
    raise exception 'Say whether the objection was fixed or could not be fixed.';
  end if;
  if length(v_note) < 3 then
    raise exception 'Write a short note on how it ended.';
  end if;
  if length(v_note) > 500 then
    raise exception 'The note is too long (500 characters at most).';
  end if;

  select * into v_obj from public.objections o where o.id = p_objection_id for update;
  if not found then
    raise exception 'Objection not found.';
  end if;
  if v_obj.resolved_at is not null then
    raise exception 'This objection is already closed.';
  end if;

  perform 1 from public.admissions a where a.id = v_obj.admission_id for update;

  update public.objections
     set resolved_at = now(),
         resolved_by = (select auth.uid()),
         resolution = p_resolution,
         resolution_note = v_note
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

revoke all on function public.resolve_objection(uuid, text, text) from public, anon, authenticated;
grant execute on function public.resolve_objection(uuid, text, text) to authenticated;

insert into public.app_migrations (version) values ('0019_objection_resolution');

commit;
