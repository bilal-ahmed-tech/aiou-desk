#!/usr/bin/env bash
# Builds a throwaway, real PostgreSQL database from the real migrations, fills it with dummy data and runs every
# database test in db/tests. Nothing here touches Supabase. Needs the PostgreSQL 16 server programs.
#
#   bash scripts/local-db/run.sh            build, seed and test
#   LOCALDB_PORT=5433 bash scripts/local-db/run.sh
#
# What it is not: Supabase's own Auth, Storage and Vault are small stand-ins (see supabase-shim.sql), and there is
# no REST layer, so it tests the database (tables, rules, functions, who may see what), not the web pages.
set -euo pipefail
cd "$(dirname "$0")/../.."
PGBIN=${PGBIN:-/usr/lib/postgresql/16/bin}
DIR=${LOCALDB_DIR:-/tmp/aiou-localdb}
PORT=${LOCALDB_PORT:-5433}
P="psql -h $DIR -p $PORT -U postgres -q"

if ! [ -d "$DIR/data" ]; then
  mkdir -p "$DIR"
  if [ "$(id -u)" = 0 ]; then chown postgres "$DIR"; RUN="su postgres -c"; else RUN="bash -c"; fi
  $RUN "$PGBIN/initdb -D $DIR/data -A trust -U postgres >/dev/null"
fi
if ! $PGBIN/pg_isready -h "$DIR" -p "$PORT" >/dev/null 2>&1; then
  if [ "$(id -u)" = 0 ]; then su postgres -c "$PGBIN/pg_ctl -D $DIR/data -o '-p $PORT -k $DIR' -l $DIR/log -w start" >/dev/null
  else "$PGBIN/pg_ctl" -D "$DIR/data" -o "-p $PORT -k $DIR" -l "$DIR/log" -w start >/dev/null; fi
fi

$P -c "drop database if exists aiou" -c "create database aiou" 2>/dev/null
P="$P -d aiou"
$P -v ON_ERROR_STOP=1 -f scripts/local-db/supabase-shim.sql >/dev/null
for f in db/migrations/*.sql; do $P -v ON_ERROR_STOP=1 -f "$f" >/dev/null; done
echo "migrations applied: $($P -tAc 'select count(*) from public.app_migrations')"
$P -c "insert into auth.users(id,email) values ('11111111-1111-4111-8111-111111111111','owner@example.com'),('22222222-2222-4222-8222-222222222222','assistant@example.com')"
$P -f db/bootstrap-owner.sql >/dev/null
$P -c "update public.profiles set role='assistant' where id='22222222-2222-4222-8222-222222222222'"
$P -v ON_ERROR_STOP=1 -f scripts/local-db/seed.sql >/dev/null
echo "dummy data: $($P -tAc 'select count(*) from students') students, $($P -tAc 'select count(*) from payments') payments"

fail=0
for t in db/tests/*.sql; do
  out=$($P -v ON_ERROR_STOP=1 -f "$t" 2>&1 || true)
  # A test that ends with "ROLLBACK RESULT: all N checks passed" reports success by raising on purpose.
  if echo "$out" | grep -qE "all cases passed|All money-flow cases passed|all [0-9]+ checks passed" || ! echo "$out" | grep -q "ERROR"; then
    echo "PASS  $(basename "$t")"
  elif echo "$out" | grep -q "ROLLBACK RESULT" && ! echo "$out" | grep -qE "WRONG REFUSAL|EXPECTED A REFUSAL|assertion"; then
    echo "PASS  $(basename "$t")"
  else
    echo "FAIL  $(basename "$t")"; echo "$out" | grep ERROR | head -2; fail=1
  fi
done
exit $fail
