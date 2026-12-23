/**
 * Applies the migrations in db/migrations/ that the linked Supabase project does not have yet.
 * Safe to run again and again: it asks the database what is already there and runs only the rest.
 *
 * Usage:
 *   pnpm db:migrate                  run what is missing
 *   pnpm db:migrate --dry-run        only list what would run
 *   pnpm db:migrate --bootstrap      also run db/bootstrap-owner.sql (first set-up only, edit it first)
 *
 * Needs a linked project (locally: pnpm db:login, then pnpm db:link). In GitHub Actions the
 * release workflow sets SUPABASE_ACCESS_TOKEN and links the project for you.
 */

import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { parseApplied, planMigrations } from "./migrate-plan.mjs";

const args = new Set(process.argv.slice(2));
const dryRun = args.has("--dry-run");
const bootstrap = args.has("--bootstrap");

const MIGRATIONS_DIR = "db/migrations";
const APPLIED_QUERY = "db/applied-migrations.sql";
const BOOTSTRAP = "db/bootstrap-owner.sql";

function query(filePath) {
  return spawnSync("pnpm", ["exec", "supabase", "db", "query", "--linked", "--file", filePath], {
    encoding: "utf8",
    shell: true,
  });
}

function fail(message, detail) {
  console.error(`\n✗ ${message}\n`);
  if (detail) console.error(detail);
  process.exit(1);
}

// 1. What does the database already have?
const asked = query(APPLIED_QUERY);
let applied;
if (asked.status === 0) {
  applied = parseApplied(asked.stdout);
} else {
  const text = `${asked.stderr}\n${asked.stdout}`;
  // A brand new project has no tracking table yet. Anything else is a real problem.
  if (/app_migrations/.test(text) && /does not exist/i.test(text)) applied = new Set();
  else fail("Could not read which migrations are already applied.", text.trim());
}

// 2. What is left to do?
const files = readdirSync(MIGRATIONS_DIR);
const { pending, blocked, unknown } = planMigrations(files, applied);

console.log(`\n${applied.size} migration(s) already applied, ${pending.length} to run.`);
if (unknown.length > 0) {
  console.warn(`  Note: the database has ${unknown.join(", ")}, which has no file in ${MIGRATIONS_DIR}.`);
}
if (blocked.length > 0) {
  fail(
    `${blocked.join(", ")} would run after newer migrations that are already applied.`,
    "Something was skipped or changed by hand. Fix the database or the file names first, then run this again.",
  );
}

if (dryRun) {
  for (const f of pending) console.log(`  would run ${f}`);
  console.log("\nDry run: nothing was changed.\n");
  process.exit(0);
}

// 3. Run them, in order. Stop at the first failure so the database is never left half way along.
for (const file of pending) {
  const result = query(join(MIGRATIONS_DIR, file));
  if (result.status !== 0) fail(`${file} failed.`, (result.stderr || result.stdout).trim());
  console.log(`  ✓ ${file}`);
}

if (bootstrap) {
  console.log("\nRunning bootstrap-owner.sql...");
  const result = query(BOOTSTRAP);
  if (result.status !== 0) fail("bootstrap-owner.sql failed.", (result.stderr || result.stdout).trim());
  console.log("  ✓ bootstrap-owner.sql");
}

console.log(pending.length === 0 ? "\n✅ Already up to date.\n" : "\n✅ All done. Run pnpm gen:types if the tables changed.\n");
