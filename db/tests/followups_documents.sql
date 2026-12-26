-- AIOU Desk: tests for follow-ups and removing documents (migration 0034). Not run automatically.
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
  a1 uuid; sid uuid; fid uuid; did uuid;
  f public.follow_ups;
  d public.documents;
begin
  if u_owner is null then raise exception 'Needs one active owner in public.profiles'; end if;
  perform pg_temp.as_user(u_owner);
  select id into a1 from public.enrol_student(
    p_full_name => 'Follow One', p_father_name => 'Father', p_cnic => '9999999999922',
    p_phone => '03001230022', p_programme_code => 'matric', p_programme_name => 'Matric',
    p_semester_count => 2, p_start_session => '2026-autumn',
    p_student_fees => array[10000], p_aiou_fees => array[3000]);
  select student_id into sid from public.admissions where id = a1;

  -- 1. Staff add a note with a due date; the note is trimmed.
  perform pg_temp.as_user(u_asst);
  f := public.add_follow_up(a1, '  Called, will pay Friday  ', current_date);
  assert f.note = 'Called, will pay Friday' and f.done_at is null, '1: add'; checks := checks + 1;
  fid := f.id;

  -- 2. Empty, too long and long-past dates are refused.
  perform pg_temp.must_fail(format('select public.add_follow_up(%L, %L)', a1, '   '), 'short note');
  checks := checks + 1;
  perform pg_temp.must_fail(format('select public.add_follow_up(%L, %L)', a1, repeat('x', 501)), 'too long');
  checks := checks + 1;
  perform pg_temp.must_fail(format('select public.add_follow_up(%L, %L, current_date - 10)', a1, 'old'), 'past');
  checks := checks + 1;

  -- 3. A due follow-up appears on the dashboard list; one without a date does not.
  perform public.add_follow_up(a1, 'No date');
  assert (select count(*) from public.attention_followups where follow_up_id = fid) = 1, '3: listed'; checks := checks + 1;
  assert (select count(*) from public.attention_followups where admission_id = a1) = 1, '4: only dated'; checks := checks + 1;

  -- 5. Mark done: leaves the list, cannot be done twice.
  f := public.complete_follow_up(fid);
  assert f.done_at is not null and f.done_by = u_asst, '5: done'; checks := checks + 1;
  assert (select count(*) from public.attention_followups where admission_id = a1) = 0, '6: gone from list'; checks := checks + 1;
  perform pg_temp.must_fail(format('select public.complete_follow_up(%L)', fid), 'already done');
  checks := checks + 1;

  -- 7. Notes cannot be deleted or edited directly.
  perform pg_temp.must_fail(format('delete from public.follow_ups where id = %L', fid), 'permission denied');
  checks := checks + 1;
  perform pg_temp.must_fail(format('update public.follow_ups set note = %L where id = %L', 'x', fid), 'permission denied');
  checks := checks + 1;

  -- 8. Removing a document hides it; the record stays; removing twice is refused.
  d := public.add_document(sid, 'photo', 'students/' || sid || '/' || gen_random_uuid() || '.jpg', 'image/jpeg', 1000, 'p.jpg', null);
  did := d.id;
  d := public.remove_document(did);
  assert d.replaced_at is not null, '8: removed'; checks := checks + 1;
  assert (select count(*) from public.documents where id = did) = 1, '9: record kept'; checks := checks + 1;
  perform pg_temp.must_fail(format('select public.remove_document(%L)', did), 'already removed');
  checks := checks + 1;

  -- 10. Signed-out visitors cannot use any of them.
  reset role;
  set local role anon;
  perform pg_temp.must_fail(format('select public.add_follow_up(%L, %L)', a1, 'x'), 'permission denied');
  checks := checks + 1;
  perform pg_temp.must_fail(format('select public.remove_document(%L)', did), 'permission denied');
  checks := checks + 1;

  raise exception 'ROLLBACK RESULT: all % checks passed', checks;
end $$;
