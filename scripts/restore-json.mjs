/**
 * Loads a backup made by backup-json.mjs into a NEW, EMPTY database.
 *
 *   BACKUP_FILE=backup.json SUPABASE_SERVICE_ROLE_KEY=... NEXT_PUBLIC_SUPABASE_URL=... node scripts/restore-json.mjs
 *
 * Before running: apply the migrations (pnpm db:migrate) and sign in once so the owner account exists.
 * It refuses to run when the database already has students or admissions, so it can never mix a
 * backup into live data. Add --dry-run to only check the file.
 * Sign-in accounts, student passwords, uploaded files and the change history are not put back (see backup-core.mjs).
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { BACKUP_FILE, SERVICE_ROLE_KEY, SUPABASE_URL } from "./config.mjs";
import { CATEGORY_TABLE, SINGLE_ROW, TABLES, checkBackup, chunk, cleanRow, summarise } from "./backup-core.mjs";

const dryRun = process.argv.includes("--dry-run");

if (BACKUP_FILE === "") {
  console.error("Set BACKUP_FILE to the backup you want to load.");
  process.exit(1);
}
const file = JSON.parse(readFileSync(BACKUP_FILE, "utf8"));
const problems = checkBackup(file);
if (problems.length > 0) {
  console.error(`This backup cannot be used:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log(`Backup from ${file.exportedAt ?? "an unknown time"}:`);
for (const line of summarise(file)) console.log(`  ${line}`);
if (dryRun) {
  console.log("\nDry run: the file looks fine. Nothing was changed.");
  process.exit(0);
}

if (SUPABASE_URL === "" || SERVICE_ROLE_KEY === "") {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.");
  process.exit(1);
}
const db = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });

async function count(table) {
  const { count: n, error } = await db.from(table).select("*", { count: "exact", head: true });
  if (error) throw new Error(`${table}: ${error.message}`);
  return n ?? 0;
}

for (const table of ["students", "admissions", "payments"]) {
  if ((await count(table)) > 0) {
    console.error(`\nStopped: "${table}" already has rows. A restore only works on an empty database.`);
    process.exit(1);
  }
}

// Only accounts that exist here may be named as who did something.
const users = await db.auth.admin.listUsers({ perPage: 1000 });
if (users.error) throw new Error(`Could not list accounts: ${users.error.message}`);
const known = new Set(users.data.users.map((u) => u.id));

async function insert(table, rows, options = {}) {
  for (const part of chunk(rows, 500)) {
    const { error } = await db.from(table).upsert(part.map((r) => cleanRow(r, known)), options);
    if (error) throw new Error(`${table}: ${error.message}`);
  }
  console.log(`  ${table}: ${rows.length}`);
}

console.log("\nRestoring...");
await insert(CATEGORY_TABLE, file.tables[CATEGORY_TABLE], { onConflict: "id", ignoreDuplicates: true });
for (const table of TABLES) await insert(table, file.tables[table]);

for (const [table, { key, keep }] of Object.entries(SINGLE_ROW)) {
  const row = file.tables[table][0];
  if (!row) continue;
  const values = Object.fromEntries(keep.map((k) => [k, row[k]]));
  const { error } = await db.from(table).update(values).eq(key, row[key]);
  if (error) throw new Error(`${table}: ${error.message}`);
  console.log(`  ${table}: updated`);
}

console.log("\nDone. Next: add the team's accounts again (Team page), then open a few admissions to check.");
console.log("Uploaded files and student passwords are not part of a backup and must be added again.");
