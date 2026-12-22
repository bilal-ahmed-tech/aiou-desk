-- Enrolment drafts: who can see what, what is refused, and the limits.
-- Run in the Supabase SQL editor. It ends with an error on purpose, so nothing is kept: read the
-- "ROLLBACK RESULT" line. Expected, in order:
--   assistant sees 0; assistant updated 0; assistant deleted 0; insert-for-other refused;
--   password refused; photo key refused; oversize refused; non-object refused; bad step refused;
--   version now 2, owner unchanged true; stale update rows 0; fresh update rows 1;
--   21st refused; insert after expiry ok; draft after student delete 0; anon refused.
-- Needs one active owner and one active assistant in public.profiles; it looks both up itself.
do $$
declare
  u_owner uuid := (select id from public.profiles where role = 'owner' and is_active limit 1);
  u_asst uuid := (select id from public.profiles where role = 'assistant' and is_active limit 1);
  d1 uuid; d2 uuid; n int; v int; o uuid; r text := '';
  stu uuid;
begin
  if u_owner is null or u_asst is null then
    raise exception 'Needs one active owner and one active assistant in public.profiles';
  end if;
  perform set_config('request.jwt.claims', json_build_object('sub', u_owner, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.enrolment_drafts (title, step, data) values ('Ayesha', 1, '{"fullName":"Ayesha","cnic":"3520212345671"}') returning id into d1;
  r := r || 'owner created; ';

  -- Nobody else can see, change or delete it, not even for the owner.
  perform set_config('request.jwt.claims', json_build_object('sub', u_asst, 'role', 'authenticated')::text, true);
  select count(*) into n from public.enrolment_drafts; r := r || 'assistant sees ' || n || '; ';
  update public.enrolment_drafts set title = 'hacked' where id = d1; get diagnostics n = row_count; r := r || 'assistant updated ' || n || '; ';
  delete from public.enrolment_drafts where id = d1; get diagnostics n = row_count; r := r || 'assistant deleted ' || n || '; ';
  begin
    insert into public.enrolment_drafts (owner_id, data) values (u_owner, '{}');
    r := r || 'ASSISTANT INSERTED FOR OWNER (BAD); ';
  exception when others then r := r || 'insert-for-other refused; '; end;

  -- Secrets, size and shape.
  begin
    insert into public.enrolment_drafts (data) values ('{"lmsPassword":"x"}');
    r := r || 'PASSWORD STORED (BAD); ';
  exception when check_violation then r := r || 'password refused; '; end;
  begin
    insert into public.enrolment_drafts (data) values ('{"studentPhoto":null}');
    r := r || 'PHOTO KEY STORED (BAD); ';
  exception when check_violation then r := r || 'photo key refused; '; end;
  begin
    insert into public.enrolment_drafts (data) values (jsonb_build_object('a', repeat(md5(random()::text), 2000)));
    r := r || 'HUGE STORED (BAD); ';
  exception when check_violation then r := r || 'oversize refused; '; end;
  begin
    insert into public.enrolment_drafts (data) values ('[1,2]');
    r := r || 'ARRAY STORED (BAD); ';
  exception when check_violation then r := r || 'non-object refused; '; end;
  begin
    insert into public.enrolment_drafts (step, data) values (9, '{}');
    r := r || 'STEP 9 STORED (BAD); ';
  exception when check_violation then r := r || 'bad step refused; '; end;

  -- The version goes up, the owner cannot be changed, and a stale save changes nothing.
  perform set_config('request.jwt.claims', json_build_object('sub', u_owner, 'role', 'authenticated')::text, true);
  update public.enrolment_drafts set title = 'Ayesha K', owner_id = u_asst where id = d1;
  select e.version, e.owner_id into v, o from public.enrolment_drafts e where e.id = d1;
  r := r || 'version now ' || v || ', owner unchanged ' || (o = u_owner) || '; ';
  update public.enrolment_drafts set title = 'stale' where id = d1 and version = 1; get diagnostics n = row_count;
  r := r || 'stale update rows ' || n || '; ';
  update public.enrolment_drafts set title = 'fresh' where id = d1 and version = 2; get diagnostics n = row_count;
  r := r || 'fresh update rows ' || n || '; ';

  -- At most 20 live drafts, and expired ones do not count.
  for i in 1..19 loop
    insert into public.enrolment_drafts (title, data) values ('d' || i, '{}');
  end loop;
  begin
    insert into public.enrolment_drafts (title, data) values ('21st', '{}');
    r := r || '21ST STORED (BAD); ';
  exception when others then r := r || '21st refused (' || sqlerrm || '); '; end;

  reset role;
  alter table public.enrolment_drafts disable trigger enrolment_drafts_bump;
  update public.enrolment_drafts set expires_at = now() - interval '1 day' where title in ('d1','d2','d3');
  alter table public.enrolment_drafts enable trigger enrolment_drafts_bump;
  perform set_config('request.jwt.claims', json_build_object('sub', u_owner, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.enrolment_drafts (title, data) values ('after expiry', '{}');
  r := r || 'insert after expiry ok; ';

  -- A draft goes with the student it was for.
  reset role;
  insert into public.students (full_name, father_name, cnic, phone) values ('Tmp Student', 'Tmp Father', '9999999999991', '03001234567') returning id into stu;
  insert into public.enrolment_drafts (owner_id, student_id, title, data) values (u_owner, stu, 'for tmp', '{}') returning id into d2;
  delete from public.students where id = stu;
  select count(*) into n from public.enrolment_drafts e where e.id = d2; r := r || 'draft after student delete ' || n || '; ';

  -- Signed out: no access.
  set local role anon;
  begin
    perform 1 from public.enrolment_drafts limit 1;
    r := r || 'ANON READ (BAD); ';
  exception when insufficient_privilege then r := r || 'anon refused; '; end;
  reset role;

  raise exception 'ROLLBACK RESULT: %', r;
end $$;
