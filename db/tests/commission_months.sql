-- AIOU Desk: database test for a whole or half programme at enrolment, and commission by month.
-- NOT run automatically.
--
-- How to run: Supabase Dashboard -> SQL Editor, paste, run all. It acts as the first active owner,
-- works inside one transaction and rolls everything back at the end. If an assertion fails the
-- script stops with a message that says which case broke.

begin;

select set_config(
  'request.jwt.claims',
  json_build_object(
    'sub', (select id from public.profiles where role = 'owner' and is_active limit 1),
    'role', 'authenticated')::text,
  true);
set local role authenticated;

do $$
declare
  v_all public.admissions;
  v_half public.admissions;
  v_late public.admissions;
  v_n integer;
  v_comm integer;
  v_rows integer;
  v_sum_months bigint;
  v_sum_admissions bigint;
  v_month date := date_trunc('month', (now() at time zone 'Asia/Karachi'))::date;
begin
  -- Case 1: the whole 4 semester programme is paid at once, so all four fees are entered.
  select * into v_all from public.enrol_student(
    p_full_name => 'Whole Programme', p_father_name => 'F', p_cnic => '9999999999971',
    p_phone => '03001234567', p_programme_code => 'matric', p_programme_name => 'Matric',
    p_semester_count => 4, p_start_session => '2026-autumn',
    p_student_fees => array[8000, 8000, 8000, 8000], p_aiou_fees => array[6000, 6000, 6000, 6000]);
  select count(*) into v_n from public.fee_items where admission_id = v_all.id and kind = 'semester';
  assert v_n = 4, format('Case 1: expected 4 fee rows, got %s', v_n);
  perform public.set_admission_status(v_all.id, 'confirmed');
  select commission into v_comm from public.admission_money where admission_id = v_all.id;
  assert v_comm = 8000, format('Case 1: commission for the whole programme should be 8000, got %s', v_comm);
  select count(*), max(commission) into v_rows, v_comm
    from public.admission_commission_by_month where admission_id = v_all.id;
  assert v_rows = 1 and v_comm = 8000,
    format('Case 1: all four fees count in one month, got rows %s commission %s', v_rows, v_comm);

  -- Case 2: half of an 8 semester programme (4 fees) is allowed.
  select * into v_half from public.enrol_student(
    p_full_name => 'Half Programme', p_father_name => 'F', p_cnic => '9999999999972',
    p_phone => '03001234568', p_programme_code => 'ba', p_programme_name => 'BA',
    p_semester_count => 8, p_start_session => '2026-autumn',
    p_student_fees => array[5000, 5000, 5000, 5000]);
  select count(*) into v_n from public.fee_items where admission_id = v_half.id and kind = 'semester';
  assert v_n = 4, format('Case 2: expected 4 fee rows for half of 8, got %s', v_n);

  -- Case 3: more fees than the programme has semesters is refused.
  begin
    perform public.enrol_student(
      p_full_name => 'Too Many', p_father_name => 'F', p_cnic => '9999999999973',
      p_phone => '03001234569', p_programme_code => 'matric', p_programme_name => 'Matric',
      p_semester_count => 4, p_start_session => '2026-autumn',
      p_student_fees => array[1, 2, 3, 4, 5]);
    raise exception 'Case 3: five fees on four semesters should have been refused';
  exception when others then
    assert sqlerrm like '%no more than%', format('Case 3: wrong error: %s', sqlerrm);
  end;

  -- Case 4: a later year is counted in the month it is added, not in the confirmation month.
  select * into v_late from public.enrol_student(
    p_full_name => 'Later Year', p_father_name => 'F', p_cnic => '9999999999974',
    p_phone => '03001234570', p_programme_code => 'matric', p_programme_name => 'Matric',
    p_semester_count => 4, p_start_session => '2026-autumn',
    p_student_fees => array[8000, 8000], p_aiou_fees => array[6000, 6000]);
  perform public.set_admission_status(v_late.id, 'confirmed');
  -- Pretend year one was entered and confirmed two months ago.
  reset role;
  -- Protection triggers keep creation dates fixed, so switch them off for this test only.
  set local session_replication_role = replica;
  update public.admissions set confirmed_on = (v_month - interval '2 months')::date where id = v_late.id;
  update public.fee_items set created_at = v_month - interval '2 months' where admission_id = v_late.id;
  set local session_replication_role = origin;
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', (select id from public.profiles where role = 'owner' and is_active limit 1),
                      'role', 'authenticated')::text, true);
  set local role authenticated;
  v_n := public.add_year_fees(v_late.id, array[8500, 8500], array[6500, 6500]);
  assert v_n = 2, 'Case 4: two semesters should have been added';
  select count(*) into v_rows from public.admission_commission_by_month where admission_id = v_late.id;
  assert v_rows = 2, format('Case 4: expected two commission months, got %s', v_rows);
  select commission into v_comm from public.admission_commission_by_month
    where admission_id = v_late.id and month = (v_month - interval '2 months')::date;
  assert v_comm = 4000, format('Case 4: year one commission in the old month should be 4000, got %s', v_comm);
  select commission into v_comm from public.admission_commission_by_month
    where admission_id = v_late.id and month = v_month;
  assert v_comm = 4000, format('Case 4: year two commission in this month should be 4000, got %s', v_comm);

  -- Case 5: the dashboard adds up to the same commission as the admissions do.
  select coalesce(sum(commission_earned), 0) into v_sum_months from public.dashboard_by_month();
  select coalesce(sum(m.commission), 0) into v_sum_admissions
    from public.admission_money m join public.admissions a on a.id = m.admission_id
    where a.status in ('confirmed', 'cancelled') and a.confirmed_on is not null;
  assert v_sum_months = v_sum_admissions,
    format('Case 5: dashboard months add to %s but admissions add to %s', v_sum_months, v_sum_admissions);

  raise notice 'commission_months.sql: all cases passed';
end;
$$;

rollback;
