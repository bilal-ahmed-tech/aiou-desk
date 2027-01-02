-- Dummy data made through the app's own functions. Change the loop range to make more (3,000 takes about 10 seconds).
-- Realistic dummy data through the app's own functions, acting as the owner.
select set_config('request.jwt.claims', json_build_object('sub','11111111-1111-4111-8111-111111111111','role','authenticated')::text, false);
set role authenticated;
do $$
declare
  i int; a uuid; progs text[] := array['matric','fa','ba','bs-cs','mba'];
  names text[] := array['Ayesha Khan','Bilal Ahmed','Sana Malik','Usman Tariq','Hina Raza','Zain Abbas','Maryam Noor','Hamza Iqbal','Fatima Yousaf','Ali Hassan'];
  p text; sc int; fee int;
begin
  for i in 1..150 loop
    p := progs[1 + i % 5]; sc := case p when 'matric' then 2 when 'fa' then 4 when 'ba' then 8 when 'bs-cs' then 8 else 4 end;
    fee := 6000 + (i % 7) * 1500;
    select id into a from public.enrol_student(
      p_full_name => names[1 + i % 10] || ' ' || i, p_father_name => 'Father ' || i,
      p_cnic => lpad((4210100000000 + i)::text, 13, '0'), p_phone => '0300' || lpad((1000000 + i)::text, 7, '0'),
      p_programme_code => p, p_programme_name => upper(p), p_semester_count => sc, p_start_session => case when i % 2 = 0 then '2026-autumn' else '2026-spring' end,
      p_student_fees => array[fee, fee], p_aiou_fees => array[fee / 3, fee / 3],
      p_discount_type => case when i % 6 = 0 then 'fixed' else null end, p_discount_value => case when i % 6 = 0 then 1000 else 0 end);
    if i % 3 <> 0 then
      perform public.record_payment(p_admission_id => a, p_amount => fee / 2, p_method => (case when i % 2 = 0 then 'cash' else 'easypaisa' end)::public.payment_method, p_paid_on => current_date - (i % 40));
    end if;
    if i % 5 = 0 then
      perform public.record_payment(p_admission_id => a, p_amount => fee, p_method => 'cash'::public.payment_method, p_paid_on => current_date - (i % 25));
    end if;
  end loop;
end $$;
