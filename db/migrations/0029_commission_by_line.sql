-- AIOU Desk, migration 0029: a whole or half programme at enrolment, and commission by month
-- Run ONCE in Supabase Dashboard -> SQL Editor, after 0001 to 0028.
--
-- * enrol_student now accepts the fees for any number of semesters from 1 up to the
--   programme length, so a student who pays half the programme or all of it at once can
--   be entered in full. The screen still starts with the first year.
-- * Commission is counted per fee line, in the month of the later of "AIOU confirmed the
--   admission" and "the fee line was added". Year one counts when AIOU confirms. A later year
--   counts in the month "Add next year" was saved, so an old month never changes.
--   admission_commission_by_month is that list, and the dashboard and Reports read it.

begin;

-- 1. Enrol with any number of semesters ------------------------------------
create or replace function public.enrol_student(
  p_programme_code text,
  p_programme_name text,
  p_start_session public.session_code,
  p_semester_count integer,
  p_student_fees integer[],
  p_student_id uuid default null,
  p_full_name text default null,
  p_father_name text default null,
  p_cnic text default null,
  p_phone text default null,
  p_whatsapp_mode public.whatsapp_mode default 'same_as_phone',
  p_whatsapp_number text default null,
  p_email text default null,
  p_district_code text default null,
  p_address text default null,
  p_student_notes text default null,
  p_delivery_mode public.delivery_mode default 'odl',
  p_campus_code text default null,
  p_status public.admission_status default 'in_process',
  p_aiou_fees integer[] default null,
  p_discount_type text default null,
  p_discount_value integer default 0,
  p_aiou_student_id text default null,
  p_admission_notes text default null,
  p_referral_name text default null,
  p_referral_phone text default null,
  p_tehsil text default null
)
returns public.admissions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_is_owner boolean;
  v_student_id uuid;
  v_existing uuid;
  v_cnic text;
  v_phone text;
  v_whatsapp text;
  v_referral_phone text;
  v_campus text;
  v_admission public.admissions;
  v_item_id uuid;
  v_prev_id uuid;
  v_k integer;
  v_aiou integer;
  v_confirmed boolean;
  v_billed integer;
begin
  if not private.is_staff() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  v_is_owner := private.is_owner();

  if p_status = 'cancelled' then
    raise exception 'A new admission cannot start as cancelled.';
  end if;
  v_campus := case when p_delivery_mode = 'face_to_face'
                   then nullif(btrim(p_campus_code), '') end;
  if p_delivery_mode = 'face_to_face' and v_campus is null then
    raise exception 'Choose a campus for a Face-to-Face programme.';
  end if;
  if p_semester_count is null or p_semester_count not between 1 and 12 then
    raise exception 'The number of semesters must be between 1 and 12.';
  end if;
  v_billed := coalesce(array_length(p_student_fees, 1), 0);
  -- The first year (two semesters) is the usual start. A student who pays for half the
  -- programme or all of it at once gets every one of those semesters entered now.
  if v_billed < 1 or v_billed > p_semester_count then
    raise exception 'Enter the student fee for at least one semester, and for no more than the % semesters of this programme.', p_semester_count;
  end if;
  if exists (select 1 from unnest(p_student_fees) f where f is null or f < 0) then
    raise exception 'Student fees must be zero or more.';
  end if;

  -- Only the owner may enter the AIOU fee or give a discount.
  if p_aiou_fees is not null then
    if not v_is_owner then
      raise exception 'Only the owner can enter the AIOU fee.' using errcode = '42501';
    end if;
    if array_length(p_aiou_fees, 1) is distinct from v_billed then
      raise exception 'Enter an AIOU fee for each of the % semesters being entered.', v_billed;
    end if;
    if exists (select 1 from unnest(p_aiou_fees) f where f is not null and f < 0) then
      raise exception 'AIOU fees must be zero or more.';
    end if;
  end if;
  if (nullif(p_discount_type, '') is not null or coalesce(p_discount_value, 0) <> 0)
     and not v_is_owner then
    raise exception 'Only the owner can give a discount.' using errcode = '42501';
  end if;

  -- The student: an existing one, or a new one ---------------------------
  if p_student_id is not null then
    perform 1 from public.students s where s.id = p_student_id;
    if not found then
      raise exception 'Student not found.';
    end if;
    v_student_id := p_student_id;
  else
    v_cnic := regexp_replace(coalesce(p_cnic, ''), '\D', '', 'g');
    v_phone := regexp_replace(coalesce(p_phone, ''), '[\s-]', '', 'g');
    v_referral_phone := nullif(regexp_replace(coalesce(p_referral_phone, ''), '[\s()-]', '', 'g'), '');

    if length(btrim(coalesce(p_full_name, ''))) = 0
       or length(btrim(coalesce(p_father_name, ''))) = 0
       or v_cnic = '' or v_phone = '' then
      raise exception 'Name, father''s name, CNIC and phone are required.';
    end if;
    if v_cnic !~ '^[0-9]{13}$' then
      raise exception 'The CNIC or B-Form number must have 13 digits.';
    end if;

    select s.id into v_existing from public.students s where s.cnic = v_cnic;
    if found then
      raise exception 'A student with this CNIC already exists.'
        using errcode = '23505', detail = v_existing::text;
    end if;

    if p_whatsapp_mode = 'different' then
      v_whatsapp := regexp_replace(coalesce(p_whatsapp_number, ''), '[\s-]', '', 'g');
      if v_whatsapp = '' then
        raise exception 'Enter the WhatsApp number, or choose "Same as phone".';
      end if;
    else
      v_whatsapp := null;
    end if;

    insert into public.students
      (full_name, father_name, cnic, phone, whatsapp_mode, whatsapp_number,
       email, district_code, tehsil, address, notes, referral_name, referral_phone)
    values
      (btrim(p_full_name), btrim(p_father_name), v_cnic, v_phone, p_whatsapp_mode, v_whatsapp,
       nullif(btrim(p_email), ''), nullif(btrim(p_district_code), ''),
       nullif(btrim(p_tehsil), ''), nullif(btrim(p_address), ''),
       nullif(btrim(p_student_notes), ''), nullif(btrim(p_referral_name), ''), v_referral_phone)
    returning id into v_student_id;
  end if;

  if exists (
    select 1 from public.admissions a
    where a.student_id = v_student_id
      and a.programme_code = p_programme_code
      and a.start_session = p_start_session
      and a.status <> 'cancelled'
  ) then
    raise exception 'This student already has this programme in this session.';
  end if;

  -- The admission --------------------------------------------------------
  insert into public.admissions
    (student_id, programme_code, programme_name, delivery_mode, campus_code,
     start_session, semester_count, status, discount_type, discount_value,
     aiou_student_id, notes)
  values
    (v_student_id, p_programme_code, btrim(p_programme_name), p_delivery_mode,
     v_campus, p_start_session, p_semester_count, p_status,
     nullif(p_discount_type, ''),
     case when nullif(p_discount_type, '') is null then 0 else coalesce(p_discount_value, 0) end,
     nullif(btrim(p_aiou_student_id), ''), nullif(btrim(p_admission_notes), ''))
  returning * into v_admission;

  -- Where to copy the AIOU fee from: the latest admission of the same programme.
  select a.id into v_prev_id
  from public.admissions a
  where a.id <> v_admission.id
    and a.programme_code = p_programme_code
    and a.delivery_mode = p_delivery_mode
    and a.status <> 'cancelled'
    and exists (
      select 1
      from public.fee_items f
      join public.semester_costs c on c.fee_item_id = f.id
      where f.admission_id = a.id and f.kind = 'semester' and c.aiou_fee is not null
    )
  order by private.session_rank(a.start_session) desc, a.created_at desc
  limit 1;

  -- One fee row per semester, each in its own session --------------------
  for v_k in 1 .. v_billed loop
    insert into public.fee_items
      (admission_id, kind, semester_number, session_code, description, student_fee)
    values
      (v_admission.id, 'semester', v_k, private.session_add(p_start_session, v_k - 1),
       'Semester ' || v_k, p_student_fees[v_k])
    returning id into v_item_id;

    v_aiou := null;
    v_confirmed := false;
    if p_aiou_fees is not null then
      v_aiou := p_aiou_fees[v_k];
      v_confirmed := v_aiou is not null;
    elsif v_prev_id is not null then
      select c.aiou_fee into v_aiou
      from public.fee_items f
      join public.semester_costs c on c.fee_item_id = f.id
      where f.admission_id = v_prev_id
        and f.kind = 'semester'
        and f.semester_number <= v_k
        and c.aiou_fee is not null
      order by f.semester_number desc
      limit 1;
    end if;

    insert into public.semester_costs (fee_item_id, aiou_fee, aiou_fee_confirmed)
    values (v_item_id, v_aiou, v_confirmed);
  end loop;

  return v_admission;
end;
$$;

-- 2. Commission by month, per admission -------------------------------------
create or replace view public.admission_commission_by_month with (security_invoker = true) as
select
  a.id as admission_id,
  date_trunc('month', d.counted_on)::date as month,
  min(d.counted_on) as counted_on,
  sum(b.amount_due)::integer as student_total,
  coalesce(sum(sc.aiou_fee), 0)::integer as aiou_total,
  (count(*) filter (where sc.aiou_fee is null))::integer as fees_missing,
  case when count(*) filter (where sc.aiou_fee is null) = 0
       then (sum(b.amount_due) - sum(sc.aiou_fee))::integer end as commission
from public.admissions a
join public.fee_item_balances b on b.admission_id = a.id
left join public.semester_costs sc on sc.fee_item_id = b.fee_item_id
cross join lateral (
  select greatest(a.confirmed_on, (b.created_at at time zone 'Asia/Karachi')::date) as counted_on
) d
where private.can_see_commission()
  and a.status = 'confirmed'
  and a.confirmed_on is not null
group by a.id, date_trunc('month', d.counted_on);

revoke all on public.admission_commission_by_month from anon, authenticated;
grant select on public.admission_commission_by_month to authenticated;

-- 3. Every month of the dashboard -------------------------------------------
create or replace function public.dashboard_by_month()
returns table (
  month_start date,
  commission_earned bigint,
  commission_unknown integer,
  collected bigint,
  other_income bigint,
  expenses bigint,
  net bigint,
  still_to_collect bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Asia/Karachi')::date;
  v_see boolean := private.can_see_commission();
  v_first date;
  v_still bigint;
begin
  if not private.is_staff() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;

  select coalesce(sum(b.balance_due), 0) into v_still
  from public.admission_balances b
  join public.admissions a on a.id = b.admission_id
  where a.status <> 'cancelled';

  select date_trunc('month', min(d))::date into v_first
  from (
    select min(a.confirmed_on) as d from public.admissions a where a.confirmed_on is not null
    union all select min(p.paid_on) from public.payments p where p.status = 'posted'
    union all select min(r.returned_on) from public.refunds r where r.status = 'posted'
    union all select min(e.entry_date) from public.ledger_entries e where e.status = 'posted'
  ) x;
  v_first := least(coalesce(v_first, date_trunc('month', v_today)::date),
                   date_trunc('month', v_today)::date);

  return query
  with months as (
    select g::date as m
    from generate_series(v_first, date_trunc('month', v_today)::date, interval '1 month') g
  ),
  comm as (
    select c.month as m,
           coalesce(sum(c.commission), 0) as earned,
           (count(*) filter (where c.fees_missing > 0))::integer as unknown
    from public.admission_commission_by_month c
    where v_see
    group by 1
  ),
  paid as (
    select date_trunc('month', p.paid_on)::date as m, sum(p.amount) as amt
    from public.payments p
    where p.status = 'posted' and not p.paid_direct_to_aiou
    group by 1
  ),
  refunded as (
    select date_trunc('month', r.returned_on)::date as m, sum(r.amount) as amt
    from public.refunds r
    where r.status = 'posted'
    group by 1
  ),
  ledger as (
    select date_trunc('month', e.entry_date)::date as m,
           coalesce(sum(e.amount) filter (where e.kind = 'income'), 0) as income,
           coalesce(sum(e.amount) filter (where e.kind = 'expense'), 0) as expense
    from public.ledger_entries e
    where e.status = 'posted'
    group by 1
  )
  select
    months.m,
    case when v_see then coalesce(comm.earned, 0)::bigint end,
    case when v_see then coalesce(comm.unknown, 0) end,
    (coalesce(paid.amt, 0) - coalesce(refunded.amt, 0))::bigint,
    coalesce(ledger.income, 0)::bigint,
    coalesce(ledger.expense, 0)::bigint,
    case when v_see
         then (coalesce(comm.earned, 0) + coalesce(ledger.income, 0) - coalesce(ledger.expense, 0))::bigint
    end,
    v_still
  from months
  left join comm on comm.m = months.m
  left join paid on paid.m = months.m
  left join refunded on refunded.m = months.m
  left join ledger on ledger.m = months.m
  order by months.m desc;
end;
$$;

revoke all on function public.dashboard_by_month() from public, anon, authenticated;
grant execute on function public.dashboard_by_month() to authenticated;

insert into public.app_migrations (version) values ('0029_commission_by_line');

commit;
