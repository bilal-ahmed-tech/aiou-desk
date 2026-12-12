-- 0018: remove two things the app never uses.
--   * dashboard_month(date): replaced by dashboard_by_month in 0010; nothing calls it.
--   * backup_runs: the backup records its last result on the settings row, so this
--     table was never written or read. It had 0 rows and nothing points at it.
begin;

drop function if exists public.dashboard_month(date);
drop table if exists public.backup_runs;

insert into public.app_migrations (version) values ('0018_drop_unused');

commit;
