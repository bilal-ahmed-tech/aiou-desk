import { paymentMethodLabel } from "@/data/payment-methods";
import { friendlyError } from "@/lib/errors";
import { formatRupees } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

/** How many rows the merged "recent activity" feed shows. */
export const ACTIVITY_FEED_LIMIT = 10;
/** How many payments and objections are read before they are merged. */
const PAYMENT_LIMIT = 8;
const OBJECTION_LIMIT = 8;

/**
 * One line in the dashboard's "recent activity" feed. Payments carry an
 * amount; objection events carry a note instead. Both link to the admission.
 */
export type ActivityEvent =
  | {
      kind: "payment";
      id: string;
      /** ISO timestamp, used for sorting and the short date. */
      occurredAt: string;
      studentName: string;
      admissionId: string;
      /** e.g. "Paid Rs 5,000 by Cash · RCP-0007". */
      text: string;
      amount: number;
      /** The student paid AIOU directly: real money, but not office income. */
      paidDirectToAiou: boolean;
    }
  | {
      kind: "objection_raised" | "objection_resolved";
      id: string;
      occurredAt: string;
      studentName: string;
      admissionId: string;
      /** The objection note for a raised objection, empty for a resolution. */
      text: string;
    };

export interface DashboardActivity {
  /** Newest first, capped at ACTIVITY_FEED_LIMIT. */
  feed: ActivityEvent[];
}

export type ActivityResult =
  | { ok: true; data: DashboardActivity }
  | { ok: false; error: string };

/** PostgREST returns a to-one embed as an object; be sure of it either way. */
function one<T>(value: T | T[] | null | undefined): T | null {
  if (value === null || value === undefined) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

interface EmbeddedAdmission {
  students: { full_name: string | null } | { full_name: string | null }[] | null;
}

function studentNameOf(admission: EmbeddedAdmission | null): string {
  const student = one(admission?.students ?? null);
  return student?.full_name ?? "";
}

/**
 * The dashboard's activity feed: the newest posted payments and the newest
 * objections (raised and resolved), merged newest first. Both roles may read
 * payments and objections, so the feed is the same for owner and assistant.
 */
export async function loadActivity(): Promise<ActivityResult> {
  const supabase = await createClient();

  const [payments, objections] = await Promise.all([
    supabase
      .from("payment_ledger")
      .select(
        "payment_id, admission_id, receipt_no, paid_on, method, amount, paid_direct_to_aiou, created_at, admissions(programme_name, students(full_name))",
      )
      .eq("status", "posted")
      .order("created_at", { ascending: false })
      .limit(PAYMENT_LIMIT),
    supabase
      .from("objections")
      .select(
        "id, admission_id, note, created_at, resolved_at, admissions(programme_name, students(full_name))",
      )
      .order("created_at", { ascending: false })
      .limit(OBJECTION_LIMIT),
  ]);

  const failure = [payments, objections].find((result) => result.error !== null);
  if (failure?.error) {
    return { ok: false, error: friendlyError(failure.error).message };
  }

  const feed: ActivityEvent[] = [];

  for (const row of payments.data ?? []) {
    const admission = one(row.admissions);
    const amount = Number(row.amount ?? 0);
    const method = paymentMethodLabel(row.method ?? "");
    const parts = [`Paid ${formatRupees(amount)} by ${method}`];
    if (row.receipt_no) parts.push(row.receipt_no);
    if (row.paid_direct_to_aiou) parts.push("paid to AIOU directly");
    feed.push({
      kind: "payment",
      id: row.payment_id ?? `payment-${feed.length}`,
      occurredAt: row.created_at ?? row.paid_on ?? "",
      studentName: studentNameOf(admission),
      admissionId: row.admission_id ?? "",
      text: parts.join(" · "),
      amount,
      paidDirectToAiou: row.paid_direct_to_aiou ?? false,
    });
  }

  for (const row of objections.data ?? []) {
    const admission = one(row.admissions);
    const name = studentNameOf(admission);
    const base = {
      id: row.id,
      studentName: name,
      admissionId: row.admission_id,
    };
    feed.push({
      ...base,
      kind: "objection_raised",
      occurredAt: row.created_at,
      text: row.note,
    });
    if (row.resolved_at) {
      feed.push({
        ...base,
        id: `${base.id}-resolved`,
        kind: "objection_resolved",
        occurredAt: row.resolved_at,
        text: "",
      });
    }
  }

  feed.sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));

  return { ok: true, data: { feed: feed.slice(0, ACTIVITY_FEED_LIMIT) } };
}
