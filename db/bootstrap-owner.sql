-- Run ONCE on a new project, after the migrations, with: pnpm db:migrate --bootstrap
-- or paste it into the Supabase SQL Editor. First create your user under Authentication, Users.
-- Then change the two values below to your own email and name. This makes you the Owner.

do $$
declare
  v_email constant text := 'owner@example.com';   -- change this
  v_name  constant text := 'Your Name';           -- and this
  v_rows  integer;
begin
  insert into public.profiles (id, full_name)
  select id, coalesce(raw_user_meta_data ->> 'full_name', '')
  from auth.users
  on conflict (id) do nothing;

  update public.profiles
  set role = 'owner', full_name = v_name
  where id = (select id from auth.users where email = v_email);
  get diagnostics v_rows = row_count;

  if v_rows = 0 then
    raise exception 'No user has the email %. Create the user first and put your own email at the top of this file.', v_email;
  end if;
end $$;
