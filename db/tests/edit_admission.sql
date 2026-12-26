-- AIOU Desk: tests for editing an admission after enrolment (migration 0033). Not run automatically.
-- Run in the Supabase SQL editor on a test database with one active owner in public.profiles.
-- It creates its own temporary assistant. Everything ends in a deliberate error, so nothing is kept.
-- A clean run ends with "ROLLBACK RESULT: all N checks passed".

create or replace function pg_temp.as_user(p_id uuid) returns void language sql as $f$
  select set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
$f$;

create or replace function pg_temp.must_fail(p_sql text, p_words text) returns void language plpgsql as $f$
begin
  execute p_sql;
  raise exception 'EXPECTED A REFUSAL but it went through: %', p_sql;
exception when others then
  if sqlerrm like 'EXPECTED A REFUSAL%' then raise; end if;
  if position(lower(p_words) in lower(sqlerrm)) = 0 and sqlerrm <> 'permission denied' then
    raise exception 'WRONG REFUSAL for [%]: wanted "%", got "%"', p_sql, p_words, sqlerrm;
  end if;
end $f$;

begin;
select set_config('test.owner', (select id::text from public.profiles where role = 'owner' and is_active limit 1), true);
-- A temporary assistant (removed by the rollback).
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values ('00000000-0000-4000-8000-0000000000aa', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
        'test-assistant@example.invalid', '', now(), '{}', '{}', now(), now());
set local role authenticated;

do $$
declare
  u_owner constant uuid := nullif(current_setting('test.owner', true), '')::uuid;
  u_asst  constant uuid := '00000000-0000-4000-8000-0000000000aa';
  checks integer := 0;
  a1 uuid; a2 uuid;
  r public.admissions;
  sid uuid;
begin
  if u_owner is null then raise exception 'Needs one active owner in public.profiles'; end if;
  perform pg_temp.as_user(u_owner);
  select id into a1 from public.enrol_student(
    p_full_name => 'Edit One', p_father_name => 'Father', p_cnic => '9999999999911',
    p_phone => '03001230011', p_programme_code => 'matric', p_programme_name => 'Matric',
    p_semester_count => 2, p_start_session => '2026-autumn',
    p_student_fees => array[10000], p_aiou_fees => array[3000]);

  select student_id into sid from public.admissions where id = a1;

  -- 1. Staff can add the AIOU student ID later, and clear it again.
  perform pg_temp.as_user(u_asst);
  r := public.update_admission_details(a1, '  AB-12345  ', current_date);
  assert r.aiou_student_id = 'AB-12345', '1: id should be trimmed'; checks := checks + 1;
  r := public.update_admission_details(a1, '   ', null);
  assert r.aiou_student_id is null and r.submitted_on is null, '2: blank clears'; checks := checks + 1;

  -- 3. Too long, and a future date, are refused.
  perform pg_temp.must_fail(format('select public.update_admission_details(%L, %L, null)', a1, repeat('x', 41)), 'too long');
  checks := checks + 1;
  perform pg_temp.must_fail(format('select public.update_admission_details(%L, null, current_date + 5)', a1), 'future');
  checks := checks + 1;

  -- 4. An assistant cannot correct the programme; the owner can.
  perform pg_temp.must_fail(format('select public.correct_admission_programme(%L, %L, %L, %L, null, %L)', a1, 'fa', 'FA', 'odl', '2026-autumn'), 'owner');
  checks := checks + 1;
  perform pg_temp.as_user(u_owner);
  r := public.correct_admission_programme(a1, 'fa', 'FA', 'odl', null, '2027-spring');
  assert r.programme_code = 'fa' and r.start_session = '2027-spring', '5: owner correction'; checks := checks + 1;

  -- 6. Face to Face needs a campus.
  perform pg_temp.must_fail(format('select public.correct_admission_programme(%L, %L, %L, %L, null, %L)', a1, 'fa', 'FA', 'face_to_face', '2027-spring'), 'campus');
  checks := checks + 1;

  -- 7. A second active admission for the same programme and session is refused.
  select id into a2 from public.enrol_student(
    p_student_id => sid, p_programme_code => 'matric', p_programme_name => 'Matric',
    p_semester_count => 2, p_start_session => '2026-autumn',
    p_student_fees => array[10000], p_aiou_fees => array[3000]);
  perform pg_temp.must_fail(format('select public.correct_admission_programme(%L, %L, %L, %L, null, %L)', a2, 'fa', 'FA', 'odl', '2027-spring'), 'already');
  checks := checks + 1;

  -- 8. "Entered by mistake" is a valid cancel reason, and a cancelled admission cannot be corrected.
  perform public.set_admission_status(a2, 'cancelled', 'entered_by_mistake', 'wrong student');
  assert (select cancel_reason from public.admissions where id = a2) = 'entered_by_mistake', '8: reason'; checks := checks + 1;
  perform pg_temp.must_fail(format('select public.correct_admission_programme(%L, %L, %L, %L, null, %L)', a2, 'fa', 'FA', 'odl', '2027-spring'), 'cancelled');
  checks := checks + 1;

  raise exception 'ROLLBACK RESULT: all % checks passed', checks;
end $$;
