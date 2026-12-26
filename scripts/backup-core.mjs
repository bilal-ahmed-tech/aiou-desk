// What a full backup holds and how it is put back. Shared by backup-json.mjs and restore-json.mjs.
//
// Held: every record the business depends on. NOT held, on purpose:
//   * sign-in accounts and student passwords (passwords live in Vault and are never copied out)
//   * the uploaded files themselves (they live in Storage; only their records are held)
//   * the change history is saved in the file but not put back by a restore
//   * temporary data: unfinished enrolments, rate limits, recovery codes

export const FORMAT_VERSION = 1;

/** In the order a restore must insert them: a table comes after the tables it points to. */
export const TABLES = [
  "students",
  "documents",
  "student_education",
  "admissions",
  "fee_items",
  "semester_costs",
  "payments",
  "payment_allocations",
  "voucher_snapshots",
  "refunds",
  "objections",
  "follow_ups",
  "ledger_entries",
];

/**
 * Saved in the file for safekeeping and reading, but not put back by a restore: the database numbers its
 * own change history, and loading old numbers into it could clash with new entries.
 */
export const ARCHIVE_ONLY = ["audit_log"];

/** How each table is sorted when read, so pages never skip or repeat a row. */
export const ORDER_BY = { payment_allocations: "payment_id", semester_costs: "fee_item_id" };

/** Small tables that already have rows in a new database. They are updated, never inserted. */
export const SINGLE_ROW = {
  settings: { key: "id", keep: ["business_name", "teacher_name", "teacher_phone", "assistant_can_see_commission", "no_news_days", "storage_limit_mb"] },
  receipt_counter: { key: "id", keep: ["last_number"] },
};

/** Categories exist in every new database; a restore adds only the ones that are missing. */
export const CATEGORY_TABLE = "ledger_categories";

/** Columns that point to a sign-in account. They are cleared when that account no longer exists. */
export const USER_COLUMNS = ["created_by", "checked_by", "voided_by", "resolved_by", "done_by", "actor_id"];

export function cleanRow(row, knownUsers) {
  const out = { ...row };
  for (const col of USER_COLUMNS) {
    if (col in out && out[col] !== null && !knownUsers.has(out[col])) out[col] = null;
  }
  return out;
}

export function chunk(list, size) {
  const parts = [];
  for (let i = 0; i < list.length; i += size) parts.push(list.slice(i, i + size));
  return parts;
}

/** Checks a backup file before anything is written. Returns a list of problems (empty when fine). */
export function checkBackup(file) {
  const problems = [];
  if (file === null || typeof file !== "object") return ["The file is not a backup."];
  if (file.format !== FORMAT_VERSION) problems.push(`Unknown backup format ${String(file.format)}.`);
  if (file.tables === null || typeof file.tables !== "object") return [...problems, "The backup has no tables."];
  for (const name of [...TABLES, CATEGORY_TABLE]) {
    if (!Array.isArray(file.tables[name])) problems.push(`The backup has no "${name}" table.`);
  }
  for (const name of Object.keys(SINGLE_ROW)) {
    if (!Array.isArray(file.tables[name])) problems.push(`The backup has no "${name}" table.`);
  }
  return problems;
}

/** Counts rows per table, for the summary a person reads. */
export function summarise(file) {
  return Object.entries(file.tables).map(([name, rows]) => `${name}: ${rows.length}`);
}
