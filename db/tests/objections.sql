-- AIOU Desk: database test for closing objections with a note. NOT run automatically.
-- Run in the Supabase SQL editor with the owner's user id below. Everything is rolled back.
begin;
select set_config('request.jwt.claims', json_build_object('sub', (select id from public.profiles where role = 'owner' and is_active limit 1), 'role', 'authenticated')::text, true);
set local role authenticated;
do $$
declare
  v_adm public.admissions; v_o1 public.objections; v_o2 public.objections; v_status text; v_n int;
begin
  select * into v_adm from public.enrol_student(
    p_full_name => 'Obj Test', p_father_name => 'F', p_cnic => '9999999999971', p_phone => '03001234571',
    p_programme_code => 'matric', p_programme_name => 'Matric', p_semester_count => 4,
    p_start_session => '2026-autumn', p_student_fees => array[7500, 7500]);
  v_o1 := public.add_objection(v_adm.id, 'CNIC copy unclear', current_date);
  v_o2 := public.add_objection(v_adm.id, 'Photo too dark', current_date);
  select status::text into v_status from public.admissions where id = v_adm.id;
  assert v_status = 'objection', 'status should be objection, got ' || v_status;
  begin perform public.resolve_objection(v_o1.id, 'fixed', '  '); raise exception 'blank note accepted';
  exception when others then assert sqlerrm like '%short note%', 'wrong error: ' || sqlerrm; end;
  begin perform public.resolve_objection(v_o1.id, 'maybe', 'x y z'); raise exception 'bad outcome accepted';
  exception when others then assert sqlerrm like '%fixed or could not%', 'wrong error: ' || sqlerrm; end;
  perform public.resolve_objection(v_o1.id, 'fixed', 'New CNIC copy accepted');
  select status::text into v_status from public.admissions where id = v_adm.id;
  assert v_status = 'objection', 'one is still open, got ' || v_status;
  perform public.resolve_objection(v_o2.id, 'not_fixed', 'Student has no other photo');
  select status::text into v_status from public.admissions where id = v_adm.id;
  assert v_status <> 'objection', 'should leave objection status, got ' || v_status;
  begin perform public.resolve_objection(v_o2.id, 'fixed', 'again ok'); raise exception 'closed twice';
  exception when others then assert sqlerrm like '%already closed%', 'wrong error: ' || sqlerrm; end;
  select count(*) into v_n from public.objections
   where admission_id = v_adm.id and resolution is not null and resolution_note is not null;
  assert v_n = 2, 'two closed with notes, got ' || v_n;
end $$;
rollback;
