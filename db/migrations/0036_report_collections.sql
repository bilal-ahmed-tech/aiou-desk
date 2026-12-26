-- 0036: money collected in a year, split by who took the payment and by programme (owner only).
-- Counts posted payments by the date they were paid. Cancelled payments are left out.

begin;

create or replace function public.report_collections(p_year integer)
returns table (kind text, label text, payments integer, collected bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_owner() then
    raise exception 'Only the owner can see this.' using errcode = '42501';
  end if;
  if p_year is null or p_year not between 2000 and 2100 then
    raise exception 'Choose a valid year.';
  end if;

  return query
  with p as (
    select pay.amount, pay.created_by, a.programme_name
    from public.payments pay
    join public.admissions a on a.id = pay.admission_id
    where pay.status = 'posted'
      and pay.paid_on >= make_date(p_year, 1, 1)
      and pay.paid_on < make_date(p_year + 1, 1, 1)
  )
  select 'assistant'::text,
         coalesce(nullif(pr.full_name, ''), 'Unknown'),
         count(*)::integer,
         sum(p.amount)::bigint
  from p left join public.profiles pr on pr.id = p.created_by
  group by 2
  union all
  select 'programme'::text, p.programme_name, count(*)::integer, sum(p.amount)::bigint
  from p group by 2
  order by 1, 4 desc;
end;
$$;
revoke all on function public.report_collections(integer) from public, anon, authenticated;
grant execute on function public.report_collections(integer) to authenticated;

insert into public.app_migrations (version) values ('0036_report_collections');

commit;
