-- 0020: a student's previous education, as on the AIOU admission form.
-- One row per degree (Matric, Intermediate, Bachelor, ...). A student can have
-- as many rows as they have degrees. The certificate is an ordinary document
-- (category "other", named after the degree) linked by document_id.
begin;

create table public.student_education (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete restrict,
  level text not null check (level in ('matric', 'intermediate', 'bachelor', 'master', 'diploma', 'other')),
  degree_name text check (degree_name is null or length(btrim(degree_name)) between 1 and 80),
  institute text not null check (length(btrim(institute)) between 1 and 120),
  roll_no text check (roll_no is null or length(btrim(roll_no)) between 1 and 30),
  passing_year smallint not null check (passing_year between 1960 and 2100),
  obtained_marks integer check (obtained_marks is null or obtained_marks >= 0),
  total_marks integer check (total_marks is null or total_marks > 0),
  grade text check (grade is null or length(btrim(grade)) between 1 and 20),
  document_id uuid references public.documents (id) on delete set null,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint student_education_marks_ok check
    (obtained_marks is null or total_marks is null or obtained_marks <= total_marks)
);
create index student_education_student_idx on public.student_education (student_id, passing_year);

create trigger student_education_set_updated_at before update on public.student_education
  for each row execute function private.set_updated_at();
create trigger student_education_audit after insert or update or delete on public.student_education
  for each row execute function private.log_change();

alter table public.student_education enable row level security;
revoke all on table public.student_education from anon, authenticated;
grant select, insert, update, delete on table public.student_education to authenticated;

create policy student_education_select on public.student_education
  for select to authenticated using ((select private.is_staff()));
create policy student_education_insert on public.student_education
  for insert to authenticated with check ((select private.is_staff()));
create policy student_education_update on public.student_education
  for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
create policy student_education_delete on public.student_education
  for delete to authenticated using ((select private.is_staff()));

insert into public.app_migrations (version) values ('0020_student_education');

commit;
