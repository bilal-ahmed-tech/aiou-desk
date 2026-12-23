-- Used by scripts/migrate.mjs: which migrations the database already has.
select version from public.app_migrations order by version;
