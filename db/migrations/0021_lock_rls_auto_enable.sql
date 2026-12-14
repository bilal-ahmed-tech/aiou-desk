-- rls_auto_enable() is an event-trigger function Supabase adds. It never needs to be called
-- through the API, so nobody signed in or signed out may run it.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

insert into public.app_migrations (version) values ('0021_lock_rls_auto_enable');
