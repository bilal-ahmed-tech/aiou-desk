import { formatDate, formatDateTime, formatNumber, formatRupees } from "@/lib/format";
import { friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

export const AUDIT_PER_PAGE = 50;

/** Tables that write to audit_log through triggers (see db/migrations). */
export const AUDIT_TABLES = [
  "profiles",
  "settings",
  "students",
  "admissions",
  "fee_items",
  "semester_costs",
  "payments",
  "payment_allocations",
  "objections",
  "refunds",
  "ledger_entries",
  "ledger_categories",
  "documents",
  "student_credentials",
  "student_education",
] as const;

export type AuditTable = (typeof AUDIT_TABLES)[number];

export type AuditOrder = "newest" | "oldest";

export interface AuditEntry {
  id: number;
  occurredAt: string;
  actorId: string | null;
  actorName: string;
  tableName: string;
  recordId: string;
  action: string;
  oldRow: Record<string, unknown> | null;
  newRow: Record<string, unknown> | null;
}

export type AuditResult =
  | { ok: true; rows: AuditEntry[]; total: number }
  | { ok: false; error: string };

/** Keeps only a known table name, or "" for all tables. */
export function cleanAuditTable(value: string): AuditTable | "" {
  return (AUDIT_TABLES as readonly string[]).includes(value) ? (value as AuditTable) : "";
}

export function cleanAuditOrder(value: string): AuditOrder {
  return value === "oldest" ? "oldest" : "newest";
}

/** Loads one page of audit rows, newest first unless asked otherwise. Owner only by RLS. */
export async function loadAuditLog(options: {
  table: AuditTable | "";
  order: AuditOrder;
  page: number;
}): Promise<AuditResult> {
  const supabase = await createClient();
  const from = (options.page - 1) * AUDIT_PER_PAGE;

  let query = supabase
    .from("audit_log")
    .select("id, occurred_at, actor_id, table_name, record_id, action, old_row, new_row", {
      count: "exact",
    })
    .order("occurred_at", { ascending: options.order === "oldest" })
    .order("id", { ascending: options.order === "oldest" })
    .range(from, from + AUDIT_PER_PAGE - 1);
  if (options.table !== "") query = query.eq("table_name", options.table);

  const [log, profiles] = await Promise.all([
    query,
    // The owner may read every profile, so names can be shown next to each change.
    supabase.from("profiles").select("id, full_name"),
  ]);
  const failure = log.error ?? profiles.error;
  if (failure) return { ok: false, error: friendlyError(failure).message };

  const names = new Map((profiles.data ?? []).map((p) => [p.id, p.full_name]));
  const rows: AuditEntry[] = (log.data ?? []).map((row) => ({
    id: row.id,
    occurredAt: row.occurred_at,
    actorId: row.actor_id,
    actorName: row.actor_id ? (names.get(row.actor_id) ?? "") : "",
    tableName: row.table_name,
    recordId: row.record_id,
    action: row.action,
    oldRow: asRow(row.old_row),
    newRow: asRow(row.new_row),
  }));

  return { ok: true, rows, total: log.count ?? rows.length };
}

function asRow(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

// ---------------------------------------------------------------------------
// Pure helpers below turn raw jsonb rows into short readable lines.
// ---------------------------------------------------------------------------

const TABLE_LABELS: Record<string, string> = {
  profiles: "Team",
  settings: "Settings",
  students: "Students",
  admissions: "Admissions",
  fee_items: "Fee items",
  semester_costs: "Semester costs",
  payments: "Payments",
  payment_allocations: "Payment allocations",
  objections: "Objections",
  refunds: "Refunds",
  ledger_entries: "Ledger entries",
  ledger_categories: "Ledger categories",
  documents: "Documents",
  student_credentials: "Credentials",
  student_education: "Education",
};

const FIELD_LABELS: Record<string, string> = {
  id: "ID",
  cnic: "CNIC",
  aiou: "AIOU",
  otp: "OTP",
};

/** Columns that change on every write and would only add noise. */
const HIDDEN_KEYS = new Set(["updated_at"]);

/** Fields worth showing first when a row is added or removed. */
const HIGHLIGHT_KEYS = [
  "full_name",
  "name",
  "title",
  "description",
  "category",
  "kind",
  "status",
  "role",
  "amount",
  "entry_date",
  "phone",
  "cnic",
  "email",
];

const MONEY_KEY = /(amount|fee|price|total|discount|commission|balance|credit|net|income|expense|cost|salary|due)/i;
const DATE_KEY = /(^|_)(date|on|at)$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}/;

export function auditTableLabel(tableName: string): string {
  return (
    TABLE_LABELS[tableName] ??
    tableName
      .split("_")
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ")
  );
}

export function auditFieldLabel(key: string): string {
  if (FIELD_LABELS[key] !== undefined) return FIELD_LABELS[key];
  return key
    .split("_")
    .filter(Boolean)
    .map((word) => FIELD_LABELS[word] ?? word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/** One value from an audit row as short readable text. */
export function formatAuditValue(key: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") {
    return MONEY_KEY.test(key) ? formatRupees(value) : formatNumber(value);
  }
  if (typeof value === "string") {
    if (DATE_KEY.test(key) && ISO_DATE.test(value)) {
      // A full timestamp gets a time, a plain date does not.
      return value.length > 10 ? formatDateTime(value) : formatDate(value);
    }
    const text = value.length > 80 ? `${value.slice(0, 77)}…` : value;
    return text;
  }
  return JSON.stringify(value);
}

function sameValue(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function isScalar(value: unknown): boolean {
  return value === null || ["string", "number", "boolean"].includes(typeof value);
}

/** The fields that differ between an old and a new row. */
export function diffAuditRows(
  oldRow: Record<string, unknown> | null,
  newRow: Record<string, unknown> | null,
): { field: string; before: unknown; after: unknown }[] {
  const oldMap = oldRow ?? {};
  const newMap = newRow ?? {};
  const keys = [...new Set([...Object.keys(oldMap), ...Object.keys(newMap)])]
    .filter((key) => !HIDDEN_KEYS.has(key))
    .sort();
  return keys
    .filter((key) => !sameValue(oldMap[key], newMap[key]))
    .map((field) => ({ field, before: oldMap[field], after: newMap[field] }));
}

/** A few telling fields of a row that was added or removed. */
export function auditHighlights(row: Record<string, unknown> | null): { field: string; text: string }[] {
  if (row === null) return [];
  const keys = Object.keys(row).filter((key) => isScalar(row[key]) && !HIDDEN_KEYS.has(key));
  const preferred = HIGHLIGHT_KEYS.filter((key) => keys.includes(key));
  const rest = keys.filter((key) => !HIGHLIGHT_KEYS.includes(key)).sort();
  const chosen = [...preferred, ...rest].slice(0, 6);
  return chosen.map((key) => ({ field: auditFieldLabel(key), text: formatAuditValue(key, row[key]) }));
}

export interface AuditDescription {
  actionLabel: string;
  /** Ready-to-show lines, already formatted. */
  lines: string[];
}

const MAX_LINES = 8;

/** Turns one audit row into a short list of readable lines for the table. */
export function describeAudit(entry: {
  action: string;
  oldRow: Record<string, unknown> | null;
  newRow: Record<string, unknown> | null;
}): AuditDescription {
  if (entry.action === "update") {
    const changes = diffAuditRows(entry.oldRow, entry.newRow);
    const lines = changes.slice(0, MAX_LINES).map((c) => {
      const field = auditFieldLabel(c.field);
      return `${field}: ${formatAuditValue(c.field, c.before)} → ${formatAuditValue(c.field, c.after)}`;
    });
    if (changes.length > MAX_LINES) lines.push(`+${changes.length - MAX_LINES} more`);
    return { actionLabel: "Updated", lines };
  }
  const row = entry.action === "insert" ? entry.newRow : entry.oldRow;
  const highlights = auditHighlights(row);
  const lines = highlights.map((h) => `${h.field}: ${h.text}`);
  if (highlights.length === 0) lines.push("No details kept.");
  return { actionLabel: entry.action === "insert" ? "Added" : "Removed", lines };
}
