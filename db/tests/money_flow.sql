-- AIOU Desk: database test for the money flow. NOT run automatically.
--
-- How to run: Supabase Dashboard -> SQL Editor, paste, run all. It acts as the first active owner.
-- Everything happens inside one transaction that is rolled back at the end, so no data stays.
-- If an assertion fails the script stops with a message that says which case broke.

begin;

-- 1. Who is acting: the first active owner.
select set_config(
  'request.jwt.claims',
  json_build_object('sub', (select id from public.profiles where role = 'owner' and is_active limit 1),
                    'role', 'authenticated')::text,
  true);
set local role authenticated;

do $$
declare
  v_adm public.admissions;
  v_id uuid;
  v_n integer;
  v_paid integer;
  v_rem integer;
  v_credit integer;
  v_p1 public.payments;
  v_p2 public.payments;
  v_p3 public.payments;
begin
  -- Case 1: a four-semester programme is enrolled with the first year only.
  select * into v_adm from public.enrol_student(
    p_full_name => 'Test Student', p_father_name => 'Test Father', p_cnic => '9999999999991',
    p_phone => '03001234567', p_programme_code => 'matric', p_programme_name => 'Matric',
    p_semester_count => 4, p_start_session => '2026-autumn', p_student_fees => array[7500, 7500]);
  v_id := v_adm.id;
  select count(*) into v_n from public.fee_items where admission_id = v_id and kind = 'semester';
  assert v_n = 2, format('Case 1: expected 2 fee rows after enrolment, got %s', v_n);

  -- Case 2: more fees than the programme has semesters is refused (a whole or half programme is fine).
  begin
    perform public.enrol_student(
      p_full_name => 'Test Two', p_father_name => 'F', p_cnic => '9999999999992', p_phone => '03001234568',
      p_programme_code => 'matric', p_programme_name => 'Matric', p_semester_count => 4,
      p_start_session => '2026-autumn', p_student_fees => array[1, 2, 3, 4, 5]);
    raise exception 'Case 2: five fees on a four-semester programme should have been refused';
  exception when others then
    assert sqlerrm like '%no more than%', format('Case 2: wrong error: %s', sqlerrm);
  end;

  -- Case 3: a part payment. 4,000 of the 7,500 for semester 1.
  v_p1 := public.record_payment(p_admission_id => v_id, p_amount => 4000, p_method => 'cash', p_paid_on => current_date);
  select paid, remaining into v_paid, v_rem from public.fee_item_status
    where admission_id = v_id and semester_number = 1;
  assert v_paid = 4000 and v_rem = 3500, format('Case 3: semester 1 paid %s remaining %s', v_paid, v_rem);

  -- Case 4: the next payment finishes semester 1 and starts semester 2.
  v_p2 := public.record_payment(p_admission_id => v_id, p_amount => 5000, p_method => 'easypaisa', p_paid_on => current_date);
  select paid into v_paid from public.fee_item_status where admission_id = v_id and semester_number = 1;
  assert v_paid = 7500, format('Case 4: semester 1 should be fully paid, got %s', v_paid);
  select paid into v_paid from public.fee_item_status where admission_id = v_id and semester_number = 2;
  assert v_paid = 1500, format('Case 4: semester 2 should have 1500, got %s', v_paid);

  -- Case 5: paying more than every recorded fee keeps the extra as credit.
  v_p3 := public.record_payment(p_admission_id => v_id, p_amount => 10000, p_method => 'cash', p_paid_on => current_date);
  select credit into v_credit from public.admission_balances where admission_id = v_id;
  assert v_credit = 4000, format('Case 5: expected 4000 credit, got %s', v_credit);

  -- Case 6: adding next year uses the credit straight away.
  v_n := public.add_year_fees(v_id, array[8000, 8000]);
  assert v_n = 2, 'Case 6: two semesters should have been added';
  select credit into v_credit from public.admission_balances where admission_id = v_id;
  assert v_credit = 0, format('Case 6: credit should be used up, got %s', v_credit);
  select paid into v_paid from public.fee_item_status where admission_id = v_id and semester_number = 3;
  assert v_paid = 4000, format('Case 6: semester 3 should have 4000, got %s', v_paid);

  -- Case 7: every year is entered, so a further year is refused.
  begin
    perform public.add_year_fees(v_id, array[9000]);
    raise exception 'Case 7: a fifth semester should have been refused';
  exception when others then
    assert sqlerrm like '%Every year%', format('Case 7: wrong error: %s', sqlerrm);
  end;

  -- Case 8: voiding a payment re-opens the fees it paid.
  perform public.void_payment(v_p2.id, 'test void');
  select balance_due into v_rem from public.admission_balances where admission_id = v_id;
  assert v_rem > 0, 'Case 8: a voided payment should bring a balance back';

  -- Case 9: the pending-next-year list has no entry once every year is entered.
  select count(*) into v_n from public.attention_next_year where admission_id = v_id;
  assert v_n = 0, 'Case 9: nothing should be pending';

  raise notice 'All money-flow cases passed.';
end $$;

rollback;
