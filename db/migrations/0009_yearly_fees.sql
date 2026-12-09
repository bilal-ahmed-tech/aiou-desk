-- AIOU Desk, migration 0009: fees are entered one year at a time
-- Run ONCE in Supabase Dashboard -> SQL Editor, after 0001 to 0008.
--
-- * Enrolment records only the first year (up to 2 semesters) of fees.
-- * add_year_fees() records the next year later, when the student returns.
-- * attention_next_year lists admissions whose next year is not recorded yet
--   and whose next semester is the current session or the one after it.

begin;

-- 1. Enrolment: first-year fees only (same signature as 0004) --------------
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
  p_admission_notes text default null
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
  if v_billed < 1 or v_billed > least(p_semester_count, 2) then
    raise exception 'Enter the student fee for the first year (up to 2 semesters).';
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
      raise exception 'Enter an AIOU fee for each of the % semesters of the first year.', v_billed;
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
       email, district_code, address, notes)
    values
      (btrim(p_full_name), btrim(p_father_name), v_cnic, v_phone, p_whatsapp_mode, v_whatsapp,
       nullif(btrim(p_email), ''), nullif(btrim(p_district_code), ''),
       nullif(btrim(p_address), ''), nullif(btrim(p_student_notes), ''))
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

-- 2. Add the next year's fees ----------------------------------------------
create or replace function public.add_year_fees(
  p_admission_id uuid,
  p_student_fees integer[],
  p_aiou_fees integer[] default null
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_adm public.admissions;
  v_done integer;
  v_n integer;
  v_k integer;
  v_item_id uuid;
  v_aiou integer;
  v_confirmed boolean;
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

  select coalesce(max(f.semester_number), 0) into v_done
  from public.fee_items f
  where f.admission_id = p_admission_id and f.kind = 'semester';

  if v_done >= v_adm.semester_count then
    raise exception 'Every year of this programme already has its fees.';
  end if;

  v_n := coalesce(array_length(p_student_fees, 1), 0);
  if v_n < 1 or v_n > least(2, v_adm.semester_count - v_done) then
    raise exception 'Enter the fee for the next year (up to % semesters).',
      least(2, v_adm.semester_count - v_done);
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
       private.session_add(v_adm.start_session, v_done + v_k - 1),
       'Semester ' || (v_done + v_k), p_student_fees[v_k])
    returning id into v_item_id;

    v_aiou := null;
    v_confirmed := false;
    if p_aiou_fees is not null then
      v_aiou := p_aiou_fees[v_k];
      v_confirmed := v_aiou is not null;
    else
      -- Copy the latest AIOU fee already on this admission; the owner confirms it.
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

  -- Money the student already paid beyond his fees now covers the new year.
  perform private.allocate_credit(p_admission_id);

  return v_n;
end;
$$;

revoke all on function public.add_year_fees(uuid, integer[], integer[])
  from public, anon, authenticated;
grant execute on function public.add_year_fees(uuid, integer[], integer[]) to authenticated;

-- 3. Reminder list: next year not recorded yet ------------------------------
create view public.attention_next_year with (security_invoker = true) as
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
  private.session_add(a.start_session, b.billed_semesters) as next_session,
  (private.session_rank(private.session_add(a.start_session, b.billed_semesters))
     - private.session_rank(private.current_session())) as sessions_away
from public.admissions a
join public.students s on s.id = a.student_id
join billed b on b.admission_id = a.id
where a.status <> 'cancelled'
  and b.billed_semesters < a.semester_count
  and private.session_rank(private.session_add(a.start_session, b.billed_semesters))
      <= private.session_rank(private.current_session()) + 1;

revoke all on public.attention_next_year from anon, authenticated;
grant select on public.attention_next_year to authenticated;

-- 4. Done ----------------------------------------------------------------------
insert into public.app_migrations (version) values ('0009_yearly_fees');

commit;
