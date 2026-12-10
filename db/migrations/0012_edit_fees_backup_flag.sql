-- AIOU Desk, migration 0012: the owner can edit a fee or the discount, and a backup flag
-- Run ONCE in Supabase Dashboard -> SQL Editor, after 0001 to 0011.
--
-- * update_fee_item(): the owner changes what the student pays for one fee line.
-- * set_discount(): the owner sets or clears the discount on an admission.
--   Both refuse a change that would leave a fee paid for more than it costs,
--   and both put any credit the student has to work.
-- * settings.backup_last_ok tells the dashboard whether the last backup worked.

begin;

alter table public.settings add column backup_last_ok boolean;

create or replace function public.update_fee_item(p_fee_item_id uuid, p_student_fee integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_adm uuid;
  v_status public.admission_status;
begin
  if not private.is_owner() then
    raise exception 'Only the owner can change a fee.' using errcode = '42501';
  end if;
  if p_student_fee is null or p_student_fee < 0 then
    raise exception 'The fee must be zero or more.';
  end if;

  select f.admission_id into v_adm from public.fee_items f where f.id = p_fee_item_id for update;
  if not found then
    raise exception 'Fee not found.';
  end if;
  select a.status into v_status from public.admissions a where a.id = v_adm for update;
  if v_status = 'cancelled' then
    raise exception 'This admission is cancelled.';
  end if;

  update public.fee_items set student_fee = p_student_fee where id = p_fee_item_id;

  if exists (select 1 from public.fee_item_status s where s.fee_item_id = p_fee_item_id and s.paid > s.amount_due) then
    raise exception 'The student has already paid more than this. Void or refund a payment first.';
  end if;
  perform private.allocate_credit(v_adm);
end;
$$;

create or replace function public.set_discount(p_admission_id uuid, p_type text, p_value integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status public.admission_status;
  v_type text := nullif(btrim(p_type), '');
begin
  if not private.is_owner() then
    raise exception 'Only the owner can change the discount.' using errcode = '42501';
  end if;
  select a.status into v_status from public.admissions a where a.id = p_admission_id for update;
  if not found then
    raise exception 'Admission not found.';
  end if;
  if v_status = 'cancelled' then
    raise exception 'This admission is cancelled.';
  end if;
  if v_type is not null and v_type not in ('fixed', 'percent') then
    raise exception 'Choose a fixed or a percent discount.';
  end if;
  if v_type = 'fixed' and coalesce(p_value, 0) < 1 then
    raise exception 'The discount must be at least 1 rupee.';
  end if;
  if v_type = 'percent' and coalesce(p_value, 0) not between 1 and 100 then
    raise exception 'A percent discount is between 1 and 100.';
  end if;

  update public.admissions
     set discount_type = v_type,
         discount_value = case when v_type is null then 0 else p_value end
   where id = p_admission_id;

  if exists (select 1 from public.fee_item_status s where s.admission_id = p_admission_id and s.paid > s.amount_due) then
    raise exception 'The student has already paid more than this. Void or refund a payment first.';
  end if;
  perform private.allocate_credit(p_admission_id);
end;
$$;

revoke all on function public.update_fee_item(uuid, integer) from public, anon, authenticated;
revoke all on function public.set_discount(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.update_fee_item(uuid, integer) to authenticated;
grant execute on function public.set_discount(uuid, text, integer) to authenticated;

insert into public.app_migrations (version) values ('0012_edit_fees_backup_flag');

commit;
