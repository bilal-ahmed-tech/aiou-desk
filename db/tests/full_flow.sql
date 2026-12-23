-- AIOU Desk: full business-flow test (discounts, objections, checks, refunds, cancelling,
-- moving a payment, pay-by dates, and who may do what). Not run automatically.
--
-- How to run: Supabase SQL editor, against a test database with one active owner and one
-- active assistant in public.profiles (it looks both up itself).
-- Everything runs in one transaction and ends with a deliberate error, so nothing is kept.
-- A failed check stops the script and says which one. A clean run ends with
-- "ROLLBACK RESULT: all N checks passed".

-- Helpers live in the temporary schema and disappear with the session.
create or replace function pg_temp.as_user(p_id uuid) returns void language sql as $f$
  select set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
$f$;

-- Runs one statement and requires it to fail with a message containing the given words.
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
-- Look the two test users up once, before the role switch (profiles are not readable
-- as an anonymous caller). Needs one active owner and one active assistant.
select set_config('test.owner', (select id::text from public.profiles where role = 'owner' and is_active limit 1), true),
       set_config('test.assistant', (select id::text from public.profiles where role = 'assistant' and is_active limit 1), true);

set local role authenticated;

do $$
declare
  u_owner constant uuid := nullif(current_setting('test.owner', true), '')::uuid;
  u_asst  constant uuid := nullif(current_setting('test.assistant', true), '')::uuid;
  checks integer := 0;
  a1 uuid; a2 uuid; a3 uuid;
  f1 uuid; f2 uuid;
  p1 uuid; p2 uuid; ob uuid; rf uuid;
  n integer; v numeric; st public.admission_status;
begin
  if u_owner is null or u_asst is null then
    raise exception 'Needs one active owner and one active assistant in public.profiles';
  end if;
  perform pg_temp.as_user(u_owner);

  -- 1. Enrol with a fixed discount of 2,000 on a two-semester first year of 10,000 each.
  select id into a1 from public.enrol_student(
    p_full_name => 'Flow One', p_father_name => 'Father', p_cnic => '9999999999901',
    p_phone => '03001230001', p_programme_code => 'matric', p_programme_name => 'Matric',
    p_semester_count => 4, p_start_session => '2026-autumn',
    p_student_fees => array[10000, 10000], p_aiou_fees => array[3000, 3000],
    p_discount_type => 'fixed', p_discount_value => 2000);
  select total_due into v from public.admission_balances where admission_id = a1;
  assert v = 18000, format('1: discount should leave 18000 due, got %s', v); checks := checks + 1;
  select id into f1 from public.fee_items where admission_id = a1 and semester_number = 1;
  select id into f2 from public.fee_items where admission_id = a1 and semester_number = 2;

  -- 2. An assistant cannot see or enter the AIOU fee, discount, or change a fee.
  perform pg_temp.as_user(u_asst);
  perform pg_temp.must_fail(format('select public.update_fee_item(%L, 9000)', f1), 'owner');
  checks := checks + 1;
  perform pg_temp.must_fail(format('select public.add_extra_fee(%L, %L, 500, 200, null)', a1, 'Late fee'), 'owner');
  checks := checks + 1;

  -- 3. An assistant records a part payment: it fills semester 1 first (8,000 after discount).
  select id into p1 from public.record_payment(p_admission_id => a1, p_amount => 5000, p_method => 'cash', p_paid_on => current_date);
  select balance_due into v from public.admission_balances where admission_id = a1;
  assert v = 13000, format('3: 5000 paid of 18000 should leave 13000, got %s', v); checks := checks + 1;

  -- 4. Pay-by date: refused in the past, accepted in the future, refused on a fully paid fee.
  perform pg_temp.must_fail(format('select public.set_fee_due_date(%L, current_date - 1)', f1), 'later date');
  checks := checks + 1;
  perform public.set_fee_due_date(f1, current_date + 10);
  select count(*) into n from public.fee_items where id = f1 and due_date = current_date + 10;
  assert n = 1, '4: the pay-by date was not saved'; checks := checks + 1;
  perform public.set_fee_due_date(f1, null);
  select count(*) into n from public.fee_items where id = f1 and due_date is null;
  assert n = 1, '4: the pay-by date was not cleared'; checks := checks + 1;

  -- 5. An assistant cannot cancel a payment, but the owner can, and the fee re-opens.
  perform pg_temp.must_fail(format('select public.void_payment(%L, %L)', p1, 'oops'), 'owner');
  checks := checks + 1;
  perform pg_temp.as_user(u_owner);
  perform pg_temp.must_fail(format('select public.void_payment(%L, %L)', p1, ''), 'reason');
  checks := checks + 1;
  perform public.void_payment(p1, 'entered twice');
  select balance_due into v from public.admission_balances where admission_id = a1;
  assert v = 18000, format('5: cancelling should restore 18000 due, got %s', v); checks := checks + 1;
  perform pg_temp.must_fail(format('select public.void_payment(%L, %L)', p1, 'again'), 'already');
  checks := checks + 1;

  -- 6. Objections: the admission cannot be confirmed until each one is resolved with a note.
  perform pg_temp.as_user(u_asst);
  perform pg_temp.must_fail(format('select public.add_objection(%L, %L, current_date)', a1, ''), 'note');
  checks := checks + 1;
  select id into ob from public.add_objection(a1, 'CNIC copy is blurry', current_date);
  perform pg_temp.must_fail(format('select public.set_admission_status(%L, %L, null, null)', a1, 'confirmed'), 'objections');
  checks := checks + 1;
  perform public.resolve_objection(ob, 'fixed', 'Sent a clear copy');
  perform pg_temp.must_fail(format('select public.resolve_objection(%L, %L, %L)', ob, 'fixed', 'Trying to close it a second time'), 'already');
  checks := checks + 1;
  perform public.set_admission_status(a1, 'confirmed', null, null);
  select status into st from public.admissions where id = a1;
  assert st = 'confirmed', '6: should be confirmed after the objection was resolved'; checks := checks + 1;

  -- 7. Needs-a-check: only a confirmed admission, the assistant flags, only the owner clears.
  perform public.set_needs_check(a1, true);
  perform pg_temp.must_fail(format('select public.mark_checked(%L)', a1), 'owner');
  checks := checks + 1;
  perform pg_temp.as_user(u_owner);
  perform public.mark_checked(a1);
  perform pg_temp.must_fail(format('select public.mark_checked(%L)', a1), 'not waiting');
  checks := checks + 1;
  -- An assistant cannot clear the owner's stamp; the owner flagging again starts a new check.
  perform pg_temp.as_user(u_asst);
  perform pg_temp.must_fail(format('select public.set_needs_check(%L, true)', a1), 'already checked');
  checks := checks + 1;
  perform pg_temp.as_user(u_owner);
  perform public.set_needs_check(a1, true);
  assert (select count(*) from public.attention_unchecked where admission_id = a1) = 1, '7: the owner re-flag should return to the list';
  checks := checks + 1;

  -- 8. Money paid, then cancelled: the money stays, the owner can return up to what was paid.
  select id into p2 from public.record_payment(p_admission_id => a1, p_amount => 12000, p_method => 'easypaisa', p_paid_on => current_date);
  perform public.set_admission_status(a1, 'cancelled', 'student_left', 'Moved away');
  perform pg_temp.must_fail(format('select public.add_extra_fee(%L, %L, 100, 0, null)', a1, 'Late'), 'cancelled');
  checks := checks + 1;
  perform pg_temp.as_user(u_asst);
  perform pg_temp.must_fail(format('select public.record_refund(%L, 1000, %L, current_date, null)', a1, 'cash'), 'owner');
  checks := checks + 1;
  perform pg_temp.must_fail(format('select public.set_admission_status(%L, %L, null, null)', a1, 'in_process'), 'owner');
  checks := checks + 1;
  perform pg_temp.as_user(u_owner);
  perform pg_temp.must_fail(format('select public.record_refund(%L, 0, %L, current_date, null)', a1, 'cash'), 'more than zero');
  checks := checks + 1;
  perform pg_temp.must_fail(format('select public.record_refund(%L, 12001, %L, current_date, null)', a1, 'cash'), 'at most');
  checks := checks + 1;
  perform pg_temp.must_fail(format('select public.record_refund(%L, 500, %L, current_date, null)', a1, 'other'), 'note');
  checks := checks + 1;
  select id into rf from public.record_refund(a1, 5000, 'cash', current_date, 'Returned in person');
  perform pg_temp.must_fail(format('select public.record_refund(%L, 7001, %L, current_date, null)', a1, 'cash'), 'at most');
  checks := checks + 1;
  perform public.void_refund(rf, 'Typed the wrong amount');
  perform public.record_refund(a1, 12000, 'cash', current_date, 'Full return');
  perform pg_temp.must_fail(format('select public.record_refund(%L, 1, %L, current_date, null)', a1, 'cash'), 'at most');
  checks := checks + 1;

  -- 9. Only the owner can reopen a cancelled admission.
  perform public.set_admission_status(a1, 'in_process', null, null);
  select status into st from public.admissions where id = a1;
  assert st = 'in_process', '9: the owner should be able to reopen'; checks := checks + 1;
  perform pg_temp.must_fail(format('select public.set_admission_status(%L, %L, null, null)', a1, 'cancelled'), 'reason');
  checks := checks + 1;

  -- 10. Moving a payment to another admission (owner only), and a fee cannot go below paid.
  select id into a2 from public.enrol_student(
    p_full_name => 'Flow Two', p_father_name => 'Father', p_cnic => '9999999999902',
    p_phone => '03001230002', p_programme_code => 'inter', p_programme_name => 'Intermediate',
    p_semester_count => 2, p_start_session => '2026-autumn', p_student_fees => array[9000, 9000]);
  select id into p1 from public.record_payment(p_admission_id => a2, p_amount => 6000, p_method => 'jazzcash', p_paid_on => current_date);
  perform pg_temp.as_user(u_asst);
  perform pg_temp.must_fail(format('select public.move_payment(%L, %L)', p1, a1), 'owner');
  checks := checks + 1;
  perform pg_temp.as_user(u_owner);
  select id into f1 from public.fee_items where admission_id = a2 and semester_number = 1;
  perform pg_temp.must_fail(format('select public.update_fee_item(%L, 5000)', f1), 'already paid');
  checks := checks + 1;
  perform public.update_fee_item(f1, 9500);
  select total_due into v from public.admission_balances where admission_id = a2;
  assert v = 18500, format('10: editing a fee should give 18500 due, got %s', v); checks := checks + 1;

  -- 11. The new dashboard flags match the dashboard lists.
  select count(*) into n from public.attention_no_news;
  assert n = (select count(*) from public.admission_list where no_news), '11: no-news list and flag disagree';
  checks := checks + 1;
  assert (select count(*) from public.attention_next_year) = (select count(*) from public.admission_list where next_year_due),
    '11: next-year list and flag disagree';
  checks := checks + 1;

  -- 12. An assistant never gets the AIOU-fee flag.
  perform pg_temp.as_user(u_asst);
  assert (select count(*) from public.admission_list where aiou_unconfirmed) = 0, '12: an assistant must not see the AIOU flag';
  checks := checks + 1;

  raise exception 'ROLLBACK RESULT: all % checks passed', checks;
end $$;
