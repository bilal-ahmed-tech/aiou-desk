-- 0030_annual_programmes.sql
-- Matric and FSc run one fee a year (Year 1 and Year 2), not two semesters a year, and a student who
-- leaves after paying keeps the commission on the fee lines that were paid in full.
--
-- 1. admissions.terms_per_year (1 = one fee a year, 2 = two semesters a year, the default).
-- 2. enrol_student and add_year_fees build "Year n" lines one year apart for terms_per_year = 1.
-- 3. attention_next_year looks one year ahead for those admissions.
-- 4. A cancelled admission still counts commission for lines paid in full, while the agent still
--    holds some of the student's money (payments received minus money returned).

begin;

alter table public.admissions
  add column terms_per_year smallint not null default 2 check (terms_per_year in (1, 2));

-- 2. Functions -------------------------------------------------------------------
drop function public.enrol_student(
  text, text, public.session_code, integer, integer[], uuid, text, text, text, text,
  public.whatsapp_mode, text, text, text, text, text, public.delivery_mode, text,
  public.admission_status, integer[], text, integer, text, text, text, text, text
);

CREATE OR REPLACE FUNCTION public.enrol_student(p_programme_code text, p_programme_name text, p_start_session session_code, p_semester_count integer, p_student_fees integer[], p_student_id uuid DEFAULT NULL::uuid, p_full_name text DEFAULT NULL::text, p_father_name text DEFAULT NULL::text, p_cnic text DEFAULT NULL::text, p_phone text DEFAULT NULL::text, p_whatsapp_mode whatsapp_mode DEFAULT 'same_as_phone'::whatsapp_mode, p_whatsapp_number text DEFAULT NULL::text, p_email text DEFAULT NULL::text, p_district_code text DEFAULT NULL::text, p_address text DEFAULT NULL::text, p_student_notes text DEFAULT NULL::text, p_delivery_mode delivery_mode DEFAULT 'odl'::delivery_mode, p_campus_code text DEFAULT NULL::text, p_status admission_status DEFAULT 'in_process'::admission_status, p_aiou_fees integer[] DEFAULT NULL::integer[], p_discount_type text DEFAULT NULL::text, p_discount_value integer DEFAULT 0, p_aiou_student_id text DEFAULT NULL::text, p_admission_notes text DEFAULT NULL::text, p_referral_name text DEFAULT NULL::text, p_referral_phone text DEFAULT NULL::text, p_tehsil text DEFAULT NULL::text, p_terms_per_year smallint DEFAULT 2)
 RETURNS admissions
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $$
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
  v_step integer;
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
  if p_terms_per_year is null or p_terms_per_year not in (1, 2) then
    raise exception 'A programme has one or two fee periods a year.';
  end if;
  -- Semester programmes run two sessions a year; Matric and FSc run one fee a year.
  v_step := 2 / p_terms_per_year;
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
     start_session, semester_count, terms_per_year, status, discount_type, discount_value,
     aiou_student_id, notes)
  values
    (v_student_id, p_programme_code, btrim(p_programme_name), p_delivery_mode,
     v_campus, p_start_session, p_semester_count, p_terms_per_year, p_status,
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
      (v_admission.id, 'semester', v_k, private.session_add(p_start_session, (v_k - 1) * v_step),
       case when p_terms_per_year = 1 then 'Year ' else 'Semester ' end || v_k, p_student_fees[v_k])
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

revoke all on function public.enrol_student(
  text, text, public.session_code, integer, integer[], uuid, text, text, text, text,
  public.whatsapp_mode, text, text, text, text, text, public.delivery_mode, text,
  public.admission_status, integer[], text, integer, text, text, text, text, text, smallint
) from public, anon, authenticated;
grant execute on function public.enrol_student(
  text, text, public.session_code, integer, integer[], uuid, text, text, text, text,
  public.whatsapp_mode, text, text, text, text, text, public.delivery_mode, text,
  public.admission_status, integer[], text, integer, text, text, text, text, text, smallint
) to authenticated;

CREATE OR REPLACE FUNCTION public.add_year_fees(p_admission_id uuid, p_student_fees integer[], p_aiou_fees integer[] DEFAULT NULL::integer[])
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $$
declare
  v_adm public.admissions;
  v_done integer;
  v_n integer;
  v_k integer;
  v_item_id uuid;
  v_aiou integer;
  v_confirmed boolean;
  v_step integer;
begin
  if not private.is_staff() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;

  select * into v_adm from public.admissions a where a.id = p_admission_id for update;
  if not found then
    raise exception 'Admission not found.';
  end if;
  if v_adm.status = 'cancelled' then
    raise exception 'This admission is cancelled.';
  end if;

  v_step := 2 / v_adm.terms_per_year;

  select coalesce(max(f.semester_number), 0) into v_done
  from public.fee_items f
  where f.admission_id = p_admission_id and f.kind = 'semester';

  if v_done >= v_adm.semester_count then
    raise exception 'Every year of this programme already has its fees.';
  end if;

  v_n := coalesce(array_length(p_student_fees, 1), 0);
  if v_n < 1 or v_n > least(v_adm.terms_per_year::integer, v_adm.semester_count - v_done) then
    raise exception 'Enter the fee for the next year (up to % fee periods).',
      least(v_adm.terms_per_year::integer, v_adm.semester_count - v_done);
  end if;
  if exists (select 1 from unnest(p_student_fees) f where f is null or f < 0) then
    raise exception 'Student fees must be zero or more.';
  end if;

  if p_aiou_fees is not null then
    if not private.is_owner() then
      raise exception 'Only the owner can enter the AIOU fee.' using errcode = '42501';
    end if;
    if array_length(p_aiou_fees, 1) is distinct from v_n then
      raise exception 'Enter an AIOU fee for each of the % semesters.', v_n;
    end if;
    if exists (select 1 from unnest(p_aiou_fees) f where f is not null and f < 0) then
      raise exception 'AIOU fees must be zero or more.';
    end if;
  end if;

  for v_k in 1 .. v_n loop
    insert into public.fee_items
      (admission_id, kind, semester_number, session_code, description, student_fee)
    values
      (p_admission_id, 'semester', v_done + v_k,
       private.session_add(v_adm.start_session, (v_done + v_k - 1) * v_step),
       case when v_adm.terms_per_year = 1 then 'Year ' else 'Semester ' end || (v_done + v_k), p_student_fees[v_k])
    returning id into v_item_id;

    v_aiou := null;
    v_confirmed := false;
    if p_aiou_fees is not null then
      v_aiou := p_aiou_fees[v_k];
      v_confirmed := v_aiou is not null;
    else
      select c.aiou_fee into v_aiou
      from public.fee_items f
      join public.semester_costs c on c.fee_item_id = f.id
      where f.admission_id = p_admission_id
        and f.kind = 'semester'
        and f.id <> v_item_id
        and c.aiou_fee is not null
      order by f.semester_number desc
      limit 1;
    end if;

    insert into public.semester_costs (fee_item_id, aiou_fee, aiou_fee_confirmed)
    values (v_item_id, v_aiou, v_confirmed);
  end loop;

  perform private.allocate_credit(p_admission_id);

  return v_n;
end;
$$;

-- 3. Reminder list: next year, one session step per fee period ---------------------
create or replace view public.attention_next_year with (security_invoker = true) as
with billed as (
  select f.admission_id, count(*)::integer as billed_semesters
  from public.fee_items f
  where f.kind = 'semester'
  group by f.admission_id
)
select
  a.id as admission_id,
  a.student_id,
  s.full_name as student_name,
  s.phone,
  a.programme_name,
  b.billed_semesters,
  a.semester_count,
  private.session_add(a.start_session, b.billed_semesters * (2 / a.terms_per_year)) as next_session,
  (private.session_rank(private.session_add(a.start_session, b.billed_semesters * (2 / a.terms_per_year)))
     - private.session_rank(private.current_session())) as sessions_away
from public.admissions a
join public.students s on s.id = a.student_id
join billed b on b.admission_id = a.id
where a.status <> 'cancelled'
  and b.billed_semesters < a.semester_count
  and private.session_rank(private.session_add(a.start_session, b.billed_semesters * (2 / a.terms_per_year)))
      <= private.session_rank(private.current_session()) + 1;

-- 4. Commission kept for fee lines paid in full when a student leaves -------------------
create or replace view public.admission_money with (security_invoker = true) as
select
  b.admission_id,
  b.total_fees,
  b.total_discount,
  b.total_due,
  case when private.can_see_commission() then c.aiou_total else null::integer end as aiou_total,
  case
    when not private.can_see_commission() then null::integer
    when a.status = 'cancelled' then
      case when held.net > 0 then kept.commission else 0 end
    when c.fees_missing = 0 then b.total_due - c.aiou_total
    else null::integer
  end as commission,
  case when private.can_see_commission() then c.fees_missing else null::integer end as aiou_fee_missing,
  case when private.can_see_commission() then c.fees_unconfirmed else null::integer end as aiou_fee_unconfirmed
from public.admission_balances b
join public.admissions a on a.id = b.admission_id
left join (
  select fi.admission_id,
         coalesce(sum(sc.aiou_fee), 0::bigint)::integer as aiou_total,
         (count(*) filter (where sc.aiou_fee is null))::integer as fees_missing,
         (count(*) filter (where sc.aiou_fee is not null and not sc.aiou_fee_confirmed))::integer as fees_unconfirmed
  from public.fee_items fi
  left join public.semester_costs sc on sc.fee_item_id = fi.id
  group by fi.admission_id
) c on c.admission_id = b.admission_id
left join lateral (
  select coalesce((select sum(p.amount) from public.payments p
                    where p.admission_id = b.admission_id and p.status = 'posted'
                      and not p.paid_direct_to_aiou), 0)
       - coalesce((select sum(r.amount) from public.refunds r
                    where r.admission_id = b.admission_id and r.status = 'posted'), 0) as net
) held on true
left join lateral (
  select case when count(*) filter (where sc.aiou_fee is null) = 0
              then coalesce(sum(fb.amount_due - sc.aiou_fee), 0)::integer
              else null::integer end as commission
  from public.fee_item_balances fb
  left join public.semester_costs sc on sc.fee_item_id = fb.fee_item_id
  where fb.admission_id = b.admission_id and fb.remaining = 0 and fb.amount_due > 0
) kept on true;

create or replace view public.admission_commission_by_month with (security_invoker = true) as
select
  a.id as admission_id,
  date_trunc('month', d.counted_on)::date as month,
  min(d.counted_on) as counted_on,
  sum(b.amount_due)::integer as student_total,
  coalesce(sum(sc.aiou_fee), 0)::integer as aiou_total,
  (count(*) filter (where sc.aiou_fee is null))::integer as fees_missing,
  case when count(*) filter (where sc.aiou_fee is null) = 0
       then (sum(b.amount_due) - sum(sc.aiou_fee))::integer
       else null::integer end as commission
from public.admissions a
join public.fee_item_balances b on b.admission_id = a.id
left join public.semester_costs sc on sc.fee_item_id = b.fee_item_id
left join lateral (
  select coalesce((select sum(p.amount) from public.payments p
                    where p.admission_id = a.id and p.status = 'posted'
                      and not p.paid_direct_to_aiou), 0)
       - coalesce((select sum(r.amount) from public.refunds r
                    where r.admission_id = a.id and r.status = 'posted'), 0) as net
) held on true
cross join lateral (
  select greatest(a.confirmed_on, (b.created_at at time zone 'Asia/Karachi')::date) as counted_on
) d
where private.can_see_commission()
  and a.confirmed_on is not null
  and (a.status = 'confirmed'
       or (a.status = 'cancelled' and b.remaining = 0 and b.amount_due > 0 and held.net > 0))
group by a.id, date_trunc('month', d.counted_on);

insert into public.app_migrations (version) values ('0030_annual_programmes');

commit;
