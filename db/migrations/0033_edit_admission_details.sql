-- 0033: fix mistakes without deleting anything.
--   * add or change the AIOU student ID and the form date after enrolment
--   * the owner can correct programme, mode, campus and starting session
--   * a cancel reason "Entered by mistake" (records are never deleted, so a wrong entry is cancelled)

begin;

alter type public.cancel_reason add value if not exists 'entered_by_mistake';

create or replace function public.update_admission_details(
  p_admission_id uuid,
  p_aiou_student_id text,
  p_submitted_on date
)
returns public.admissions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_adm public.admissions;
  v_id text := nullif(btrim(coalesce(p_aiou_student_id, '')), '');
begin
  if not private.is_staff() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  if v_id is not null and char_length(v_id) > 40 then
    raise exception 'The AIOU student ID is too long.';
  end if;
  if p_submitted_on is not null and p_submitted_on > current_date + 1 then
    raise exception 'The form date cannot be in the future.';
  end if;

  select * into v_adm from public.admissions a where a.id = p_admission_id for update;
  if not found then
    raise exception 'Admission not found.';
  end if;

  update public.admissions
     set aiou_student_id = v_id, submitted_on = p_submitted_on
   where id = p_admission_id
  returning * into v_adm;
  return v_adm;
end;
$$;

-- Owner only. Fees and payments are not touched: change a fee on its own afterwards if needed.
create or replace function public.correct_admission_programme(
  p_admission_id uuid,
  p_programme_code text,
  p_programme_name text,
  p_delivery_mode public.delivery_mode,
  p_campus_code text,
  p_start_session public.session_code
)
returns public.admissions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_adm public.admissions;
begin
  if not private.is_owner() then
    raise exception 'Only the owner can correct the programme.' using errcode = '42501';
  end if;
  if coalesce(btrim(p_programme_code), '') = '' or coalesce(btrim(p_programme_name), '') = '' then
    raise exception 'Choose a programme.';
  end if;
  if (p_delivery_mode = 'face_to_face') <> (p_campus_code is not null) then
    raise exception 'Choose a campus for Face to Face, and none for distance learning.';
  end if;

  select * into v_adm from public.admissions a where a.id = p_admission_id for update;
  if not found then
    raise exception 'Admission not found.';
  end if;
  if v_adm.status = 'cancelled' then
    raise exception 'A cancelled admission cannot be changed.';
  end if;

  begin
    update public.admissions
       set programme_code = btrim(p_programme_code),
           programme_name = btrim(p_programme_name),
           delivery_mode = p_delivery_mode,
           campus_code = p_campus_code,
           start_session = p_start_session
     where id = p_admission_id
    returning * into v_adm;
  exception when unique_violation then
    raise exception 'This student already has an active admission for that programme and session.';
  end;
  return v_adm;
end;
$$;

revoke all on function public.update_admission_details(uuid, text, date) from public, anon, authenticated;
revoke all on function public.correct_admission_programme(uuid, text, text, public.delivery_mode, text, public.session_code) from public, anon, authenticated;
grant execute on function public.update_admission_details(uuid, text, date) to authenticated;
grant execute on function public.correct_admission_programme(uuid, text, text, public.delivery_mode, text, public.session_code) to authenticated;

insert into public.app_migrations (version) values ('0033_edit_admission_details');

commit;
