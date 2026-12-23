-- AIOU Desk: database test for Matric / FSc (one fee a year) and for a student who leaves.
-- NOT run automatically.
--
-- How to run: Supabase Dashboard -> SQL Editor, paste, run all. It acts as the first active owner,
-- works inside one transaction and rolls everything back at the end.

begin;

select set_config(
  'request.jwt.claims',
  json_build_object('sub', (select id from public.profiles where role = 'owner' and is_active limit 1),
                    'role', 'authenticated')::text,
  true);
set local role authenticated;

do $$
declare
  v_y public.admissions; v_w public.admissions; v_l public.admissions; v_f public.admissions;
  v_n integer; v_s text; v_d text; v_comm integer; v_rows integer; v_before integer; v_p public.payments;
  v_sum_months bigint; v_sum_adm bigint;
begin
  -- Case 1: Matric is one fee a year. Year 1 now, Year 2 later, one year apart.
  select * into v_y from public.enrol_student(
    p_full_name => 'Matric Student', p_father_name => 'F', p_cnic => '9999999999981',
    p_phone => '03001234571', p_programme_code => 'matric', p_programme_name => 'Matric',
    p_semester_count => 2, p_start_session => '2026-autumn', p_terms_per_year => 1::smallint,
    p_student_fees => array[12000]);
  assert v_y.terms_per_year = 1, 'Case 1: terms_per_year not saved';
  select description, session_code into v_d, v_s from public.fee_items where admission_id = v_y.id and semester_number = 1;
  assert v_d = 'Year 1' and v_s = '2026-autumn', format('Case 1: first line is %s in %s', v_d, v_s);
  begin
    perform public.add_year_fees(v_y.id, array[1, 2]);
    raise exception 'Case 1: two years at once should have been refused';
  exception when others then
    assert sqlerrm like '%up to 1 fee periods%', format('Case 1: wrong error: %s', sqlerrm);
  end;
  v_n := public.add_year_fees(v_y.id, array[13000]);
  assert v_n = 1, 'Case 1: one year should be added';
  select description, session_code into v_d, v_s from public.fee_items where admission_id = v_y.id and semester_number = 2;
  assert v_d = 'Year 2' and v_s = '2027-autumn', format('Case 1: year two is %s in %s', v_d, v_s);

  -- Case 2: the whole of Matric at once.
  select * into v_w from public.enrol_student(
    p_full_name => 'Matric Whole', p_father_name => 'F', p_cnic => '9999999999982',
    p_phone => '03001234572', p_programme_code => 'matric', p_programme_name => 'Matric',
    p_semester_count => 2, p_start_session => '2026-spring', p_terms_per_year => 1::smallint,
    p_student_fees => array[12000, 12000]);
  select count(*) into v_n from public.fee_items where admission_id = v_w.id and kind = 'semester';
  assert v_n = 2, 'Case 2: both years should be entered';
  select session_code into v_s from public.fee_items where admission_id = v_w.id and semester_number = 2;
  assert v_s = '2027-spring', format('Case 2: year two session is %s', v_s);

  -- Case 3: a semester programme still steps one session at a time.
  select * into v_f from public.enrol_student(
    p_full_name => 'Semester Student', p_father_name => 'F', p_cnic => '9999999999983',
    p_phone => '03001234573', p_programme_code => 'matric', p_programme_name => 'Test semesters',
    p_semester_count => 4, p_start_session => '2026-autumn',
    p_student_fees => array[8000, 8000]);
  select description, session_code into v_d, v_s from public.fee_items where admission_id = v_f.id and semester_number = 2;
  assert v_d = 'Semester 2' and v_s = '2027-spring', format('Case 3: semester two is %s in %s', v_d, v_s);

  -- Case 4: a student pays semesters 1 and 2 in full and leaves. Commission stays for those two.
  select * into v_l from public.enrol_student(
    p_full_name => 'Leaves Early', p_father_name => 'F', p_cnic => '9999999999984',
    p_phone => '03001234574', p_programme_code => 'matric', p_programme_name => 'Four semesters',
    p_semester_count => 4, p_start_session => '2026-autumn',
    p_student_fees => array[8000, 8000, 8000, 8000], p_aiou_fees => array[6000, 6000, 6000, 6000]);
  perform public.set_admission_status(v_l.id, 'confirmed');
  v_p := public.record_payment(p_admission_id => v_l.id, p_amount => 16000, p_method => 'cash', p_paid_on => current_date);
  select commission into v_before from public.admission_money where admission_id = v_l.id;
  assert v_before = 8000, format('Case 4: commission before leaving should be 8000, got %s', v_before);
  perform public.set_admission_status(v_l.id, 'cancelled', 'student_left');
  select commission into v_comm from public.admission_money where admission_id = v_l.id;
  assert v_comm = 4000, format('Case 4: after leaving only the two paid semesters count (4000), got %s', v_comm);
  select coalesce(sum(commission), 0) into v_comm from public.admission_commission_by_month where admission_id = v_l.id;
  assert v_comm = 4000, format('Case 4: month view should also show 4000, got %s', v_comm);

  -- Case 5: if every rupee is returned, no commission is kept.
  perform public.record_refund(v_l.id, 16000, 'cash', current_date, 'returned');
  select commission into v_comm from public.admission_money where admission_id = v_l.id;
  assert v_comm = 0, format('Case 5: after a full refund commission should be 0, got %s', v_comm);
  select count(*) into v_rows from public.admission_commission_by_month where admission_id = v_l.id;
  assert v_rows = 0, format('Case 5: month view should have no rows, got %s', v_rows);

  -- Case 6: dashboard months and admissions still add to the same total.
  select coalesce(sum(commission_earned), 0) into v_sum_months from public.dashboard_by_month();
  select coalesce(sum(m.commission), 0) into v_sum_adm
    from public.admission_money m join public.admissions a on a.id = m.admission_id
    where a.status in ('confirmed', 'cancelled') and a.confirmed_on is not null;
  assert v_sum_months = v_sum_adm, format('Case 6: dashboard %s vs admissions %s', v_sum_months, v_sum_adm);

  raise notice 'annual_and_leaving.sql: all cases passed';
end $$;

rollback;
