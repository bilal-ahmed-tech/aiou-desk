-- AIOU Desk: database test for previous education. NOT run automatically.
-- Run in the Supabase SQL editor. It acts as the first active owner. Everything is rolled back.
begin;
select set_config('request.jwt.claims', json_build_object('sub', (select id from public.profiles where role = 'owner' and is_active limit 1), 'role', 'authenticated')::text, true);
set local role authenticated;
do $$
declare v_adm public.admissions; v_edu uuid; v_n int;
begin
  select * into v_adm from public.enrol_student(
    p_full_name => 'Edu Test', p_father_name => 'F', p_cnic => '9999999999981', p_phone => '03001234581',
    p_programme_code => 'matric', p_programme_name => 'Matric', p_semester_count => 4,
    p_start_session => '2026-autumn', p_student_fees => array[7500, 7500]);
  insert into public.student_education (student_id, level, degree_name, institute, passing_year, obtained_marks, total_marks, grade)
    values (v_adm.student_id, 'matric', 'Science', 'BISE Lahore', 2015, 850, 1050, 'A') returning id into v_edu;
  insert into public.student_education (student_id, level, institute, passing_year)
    values (v_adm.student_id, 'intermediate', 'BISE Lahore', 2017);
  select count(*) into v_n from public.student_education where student_id = v_adm.student_id;
  assert v_n = 2, 'expected 2 degrees, got ' || v_n;
  begin insert into public.student_education (student_id, level, institute, passing_year, obtained_marks, total_marks)
        values (v_adm.student_id, 'bachelor', 'X', 2020, 900, 800); raise exception 'marks accepted';
  exception when check_violation then null; end;
  begin insert into public.student_education (student_id, level, institute, passing_year)
        values (v_adm.student_id, 'bachelor', 'X', 1900); raise exception 'year accepted';
  exception when check_violation then null; end;
  begin insert into public.student_education (student_id, level, institute, passing_year)
        values (v_adm.student_id, 'phd', 'X', 2020); raise exception 'level accepted';
  exception when check_violation then null; end;
  update public.student_education set grade = 'A+' where id = v_edu;
  delete from public.student_education where id = v_edu;
  select count(*) into v_n from public.student_education where student_id = v_adm.student_id;
  assert v_n = 1, 'one degree should be left, got ' || v_n;
end $$;
rollback;
