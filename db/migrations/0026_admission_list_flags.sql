-- 0026_admission_list_flags.sql
-- Three yes/no columns on the admissions list, so the dashboard's "See all" links open exactly
-- the same admissions that the dashboard list counted. Each flag reads the dashboard's own view,
-- so the two can never disagree. The AIOU flag is always false for someone who may not see
-- commission, because its source view is empty for them.

begin;

create or replace view public.admission_list
with (security_invoker = true) as
select
  a.id as admission_id,
  a.student_id,
  s.full_name as student_name,
  s.father_name,
  s.cnic,
  s.phone,
  a.programme_code,
  a.programme_name,
  a.delivery_mode,
  a.campus_code,
  a.start_session,
  a.semester_count,
  a.status,
  a.needs_check,
  a.checked_at,
  a.created_at,
  b.total_due,
  b.paid_total,
  b.balance_due,
  b.credit,
  exists (select 1 from public.attention_next_year x where x.admission_id = a.id) as next_year_due,
  exists (select 1 from public.attention_no_news x where x.admission_id = a.id) as no_news,
  exists (select 1 from public.attention_aiou_fees x where x.admission_id = a.id) as aiou_unconfirmed
from public.admissions a
join public.students s on s.id = a.student_id
join public.admission_balances b on b.admission_id = a.id;

insert into public.app_migrations (version) values ('0026_admission_list_flags');

commit;
