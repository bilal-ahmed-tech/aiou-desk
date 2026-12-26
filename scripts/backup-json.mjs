/**
 * Saves every record to one JSON file that restore-json.mjs can load into an empty database.
 *
 *   SUPABASE_SERVICE_ROLE_KEY=... NEXT_PUBLIC_SUPABASE_URL=... BACKUP_FILE=backup.json node scripts/backup-json.mjs
 *
 * The file contains personal data. Keep it private; the daily GitHub workflow encrypts it.
 * Read the first lines of backup-core.mjs for what is and is not included.
 */
import { createClient } from "@supabase/supabase-js";
import { writeFileSync } from "node:fs";
import { BACKUP_FILE, SERVICE_ROLE_KEY, SUPABASE_URL } from "./config.mjs";
import { ARCHIVE_ONLY, CATEGORY_TABLE, FORMAT_VERSION, ORDER_BY, SINGLE_ROW, TABLES, summarise } from "./backup-core.mjs";

if (SUPABASE_URL === "" || SERVICE_ROLE_KEY === "" || BACKUP_FILE === "") {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and BACKUP_FILE first.");
  process.exit(1);
}

const db = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const PAGE = 1000;

async function readAll(table) {
  const rows = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db.from(table).select("*").order(ORDER_BY[table] ?? "id", { ascending: true }).range(from, from + PAGE - 1);
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...data);
    if (data.length < PAGE) return rows;
  }
}

const tables = {};
for (const name of [CATEGORY_TABLE, ...TABLES, ...ARCHIVE_ONLY, ...Object.keys(SINGLE_ROW)]) {
  tables[name] = await readAll(name);
}

writeFileSync(BACKUP_FILE, JSON.stringify({ format: FORMAT_VERSION, exportedAt: new Date().toISOString(), tables }));
console.log(`Backup written to ${BACKUP_FILE}`);
for (const line of summarise({ tables })) console.log(`  ${line}`);
