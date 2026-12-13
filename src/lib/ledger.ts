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

export const LEDGER_PER_PAGE = 25;

export interface Ledger {
  categories: LedgerCategory[];
  /** One page of entries, narrowed by the search and the income or expense choice. */
  entries: LedgerEntry[];
  /** How many entries match, across all pages. */
  matching: number;
  /** Totals for the whole month (or all time), whatever is typed in the search. */
  income: number;
  expense: number;
}

export type LedgerResult = { ok: true; data: Ledger } | { ok: false; error: string };

export interface LedgerOptions {
  page: number;
  /** Words to find in the note or the category name. Already cleaned. */
  q: string;
  kind: LedgerKind | "all";
}

const SUM_CHUNK = 1000;

/** `monthKey` of null loads every month at once. */
export async function loadLedger(monthKey: string | null, options: LedgerOptions): Promise<LedgerResult> {
  const supabase = await createClient();
  const inRange = <T extends { gte: (c: string, v: string) => T; lt: (c: string, v: string) => T }>(query: T): T =>
    monthKey === null
      ? query
      : query.gte("entry_date", monthStart(monthKey)).lt("entry_date", monthStart(shiftMonth(monthKey, 1)));

  // Names of every category, switched off ones too, so old entries keep their name.
  const categoryRows = await supabase.from("ledger_categories").select("id, kind, name, is_active").order("name");
  if (categoryRows.error) return { ok: false, error: friendlyError(categoryRows.error).message };
  const names = new Map(categoryRows.data.map((c) => [c.id, c.name]));

  // One page of entries.
  const from = (options.page - 1) * LEDGER_PER_PAGE;
  let entriesQuery = inRange(
    supabase
      .from("ledger_entries")
      .select("id, kind, category_id, amount, entry_date, note, status, void_reason", { count: "exact" }),
  )
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })
    .range(from, from + LEDGER_PER_PAGE - 1);
  if (options.kind !== "all") entriesQuery = entriesQuery.eq("kind", options.kind);
  if (options.q !== "") {
    const needle = options.q.toLowerCase();
    const ids = categoryRows.data.filter((c) => c.name.toLowerCase().includes(needle)).map((c) => c.id);
    entriesQuery = entriesQuery.or(
      ids.length > 0 ? `note.ilike.%${options.q}%,category_id.in.(${ids.join(",")})` : `note.ilike.%${options.q}%`,
    );
  }
  const entries = await entriesQuery;
  if (entries.error) return { ok: false, error: friendlyError(entries.error).message };

  // Totals read in chunks, because one request returns at most a thousand rows.
  let income = 0;
  let expense = 0;
  for (let start = 0; ; start += SUM_CHUNK) {
    const chunk = await inRange(supabase.from("ledger_entries").select("kind, amount").eq("status", "posted"))
      .order("id")
      .range(start, start + SUM_CHUNK - 1);
    if (chunk.error) return { ok: false, error: friendlyError(chunk.error).message };
    for (const row of chunk.data) {
      if (row.kind === "income") income += row.amount;
      else expense += row.amount;
    }
    if (chunk.data.length < SUM_CHUNK) break;
  }

  return {
    ok: true,
    data: {
      categories: categoryRows.data
        .filter((c) => c.is_active)
        .map((c) => ({ id: c.id, kind: c.kind, name: c.name })),
      entries: entries.data.map((e) => ({
        id: e.id,
        kind: e.kind,
        categoryName: names.get(e.category_id) ?? "Other",
        amount: e.amount,
        entryDate: e.entry_date,
        note: e.note,
        status: e.status === "voided" ? "voided" : "posted",
        voidReason: e.void_reason,
      })),
      matching: entries.count ?? entries.data.length,
      income,
      expense,
    },
  };
}
