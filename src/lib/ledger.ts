import { friendlyError } from "@/lib/errors";
import { monthStart, shiftMonth } from "@/lib/months";
import { createClient } from "@/lib/supabase/server";

export type LedgerKind = "income" | "expense";

export interface LedgerCategory {
  id: string;
  kind: LedgerKind;
  name: string;
}

export interface LedgerEntry {
  id: string;
  kind: LedgerKind;
  categoryName: string;
  amount: number;
  entryDate: string;
  note: string | null;
  status: "posted" | "voided";
  voidReason: string | null;
}

export interface Ledger {
  categories: LedgerCategory[];
  entries: LedgerEntry[];
  income: number;
  expense: number;
}

export type LedgerResult = { ok: true; data: Ledger } | { ok: false; error: string };

/** `monthKey` of null loads every month at once. */
export async function loadLedger(monthKey: string | null): Promise<LedgerResult> {
  const supabase = await createClient();
  let entriesQuery = supabase
    .from("ledger_entries")
    .select("id, kind, category_id, amount, entry_date, note, status, void_reason");
  if (monthKey !== null) {
    entriesQuery = entriesQuery
      .gte("entry_date", monthStart(monthKey))
      .lt("entry_date", monthStart(shiftMonth(monthKey, 1)));
  }
  const [categories, entries] = await Promise.all([
    supabase.from("ledger_categories").select("id, kind, name").eq("is_active", true).order("name"),
    entriesQuery.order("entry_date", { ascending: false }).order("created_at", { ascending: false }),
  ]);
  const failure = [categories, entries].find((r) => r.error !== null);
  if (failure?.error) return { ok: false, error: friendlyError(failure.error).message };

  const names = new Map(categories.data?.map((c) => [c.id, c.name]));
  const rows: LedgerEntry[] = (entries.data ?? []).map((e) => ({
    id: e.id,
    kind: e.kind,
    categoryName: names.get(e.category_id) ?? "Other",
    amount: e.amount,
    entryDate: e.entry_date,
    note: e.note,
    status: e.status === "voided" ? "voided" : "posted",
    voidReason: e.void_reason,
  }));
  const sum = (kind: LedgerKind) =>
    rows.filter((r) => r.kind === kind && r.status === "posted").reduce((t, r) => t + r.amount, 0);

  return {
    ok: true,
    data: {
      categories: (categories.data ?? []).map((c) => ({ id: c.id, kind: c.kind, name: c.name })),
      entries: rows,
      income: sum("income"),
      expense: sum("expense"),
    },
  };
}
