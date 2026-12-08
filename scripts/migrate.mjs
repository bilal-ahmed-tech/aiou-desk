/**
 * Runs all migrations in db/migrations/ against your linked Supabase project,
 * then runs db/bootstrap-owner.sql.
 *
 * Usage:
 *   pnpm db:migrate
 *
 * Requirements:
 *   - Logged in:  pnpm db:login
 *   - Linked:     pnpm db:link
 */

import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";

function runFile(filePath, label) {
  // supabase db query --linked --file <path>
  const result = spawnSync(
    "pnpm",
    ["exec", "supabase", "db", "query", "--linked", "--file", filePath],
    { encoding: "utf8", shell: true },
  );

  if (result.status !== 0) {
    console.error(`\n✗ ${label} failed:\n`);
    console.error(result.stderr || result.stdout);
    process.exit(1);
  }

  console.log(`  ✓ ${label}`);
}

const MIGRATIONS_DIR = "db/migrations";
const BOOTSTRAP      = "db/bootstrap-owner.sql";

const files = readdirSync(MIGRATIONS_DIR)
  .filter((f) => f.endsWith(".sql"))
  .sort();

console.log(`\nRunning ${files.length} migration(s)...\n`);

for (const file of files) {
  runFile(join(MIGRATIONS_DIR, file), file);
}

console.log("\nRunning bootstrap-owner.sql...");
runFile(BOOTSTRAP, "bootstrap-owner.sql");

console.log("\n✅ All done.\n");
console.log("Next steps:");
console.log("  pnpm gen:types");
console.log("  pnpm dev\n");
