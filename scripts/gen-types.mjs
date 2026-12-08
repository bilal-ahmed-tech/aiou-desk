// Generates db/types/database.types.ts from your Supabase project.
//
// Run it with:  pnpm gen:types
// First time only:  pnpm supabase login
//
// It reads the project ID from NEXT_PUBLIC_SUPABASE_URL in .env.local, asks the
// Supabase CLI for the types, checks the answer, and only then writes the file.
// If anything goes wrong, your existing types file is left untouched.

import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const OUTPUT_FILE = "db/types/database.types.ts";

try {
  process.loadEnvFile(".env.local");
} catch {
  // No .env.local file: the variable may already be set in the environment.
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const match = /^https:\/\/([a-z0-9]+)\.supabase\.co/.exec(url);
if (!match) {
  console.error("Could not read the project ID from NEXT_PUBLIC_SUPABASE_URL in .env.local.");
  process.exit(1);
}
const projectId = match[1];

// --agent no stops the CLI from adding hints to the output.
const command = `pnpm exec supabase gen types --lang typescript --project-id ${projectId} --schema public --agent no`;
const result = spawnSync(command, { encoding: "utf8", shell: true });

if (result.status !== 0) {
  console.error(result.stderr || result.stdout || "The Supabase CLI failed.");
  console.error("\nNothing was written. If you are not signed in, run: pnpm supabase login");
  process.exit(1);
}

// Remove any hint lines the CLI may have added, then check the answer looks right.
const types = result.stdout.replace(/^.*claude-code-hint.*(\r?\n|$)/gm, "");
if (!types.includes("export type Database")) {
  console.error("The Supabase CLI did not return database types. Nothing was written.");
  process.exit(1);
}

mkdirSync("db/types", { recursive: true });
writeFileSync(OUTPUT_FILE, types, "utf8");
console.error(`Wrote ${OUTPUT_FILE} (${types.length} characters).`);
