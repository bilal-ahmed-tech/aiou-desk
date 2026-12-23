/**
 * Works out which migration files still need to run. No database access here, so it is easy to test.
 * Every migration file ends by writing its own name (without .sql) into public.app_migrations.
 */

/** Pulls migration names out of whatever the query printed (a table, JSON or CSV all work). */
export function parseApplied(output) {
  return new Set(String(output).match(/\b\d{4}_[a-z0-9_]+\b/g) ?? []);
}

/**
 * @param {string[]} files    file names in db/migrations, for example "0007_dashboard.sql"
 * @param {Set<string>} applied  names already in the database
 * @returns {{ pending: string[], blocked: string[], unknown: string[] }}
 *   pending: files to run, in order.
 *   blocked: pending files that sort before one already applied. Something was skipped or edited
 *            by hand, so running them blindly could break the database.
 *   unknown: names in the database that have no file here.
 */
export function planMigrations(files, applied) {
  const sorted = files.filter((f) => f.endsWith(".sql")).sort();
  const name = (f) => f.replace(/\.sql$/, "");
  const known = new Set(sorted.map(name));
  const pending = sorted.filter((f) => !applied.has(name(f)));
  const latestApplied =
    [...applied]
      .filter((v) => known.has(v))
      .sort()
      .at(-1) ?? "";
  const blocked = pending.filter((f) => name(f) < latestApplied);
  const unknown = [...applied].filter((v) => !known.has(v)).sort();
  return { pending, blocked, unknown };
}
