-- Run ONCE after migration 0001, in the Supabase SQL Editor.
-- Replace the email and the name with yours. This makes you the Owner.

insert into public.profiles (id, full_name)
select id, coalesce(raw_user_meta_data ->> 'Bilal Ahmed', '')
from auth.users
on conflict (id) do nothing;

update public.profiles
set role = 'owner', full_name = 'Bilal Ahmed'
where id = (select id from auth.users where email = 'bilalahmed19015@gmail.com');
