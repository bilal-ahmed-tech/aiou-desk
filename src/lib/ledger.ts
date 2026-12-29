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

/** `monthKey` of null loads every month at once. */
export async function loadLedger(monthKey: string | null, options: LedgerOptions): Promise<LedgerResult> {
  const supabase = await createClient();
  const inRange = <T extends { gte: (c: string, v: string) => T; lt: (c: string, v: string) => T }>(query: T): T =>
    monthKey === null
      ? query
      : query.gte("entry_date", monthStart(monthKey)).lt("entry_date", monthStart(shiftMonth(monthKey, 1)));

  // The three questions do not depend on each other (only a text search needs the category names first), so they
  // are asked together: one wait instead of three.
  const from = (options.page - 1) * LEDGER_PER_PAGE;
  const buildEntries = (matchingCategoryIds: string[]) => {
    let query = inRange(
      supabase
        .from("ledger_entries")
        .select("id, kind, category_id, amount, entry_date, note, status, void_reason", { count: "exact" }),
    )
      .order("entry_date", { ascending: false })
      .order("created_at", { ascending: false })
      .range(from, from + LEDGER_PER_PAGE - 1);
    if (options.kind !== "all") query = query.eq("kind", options.kind);
    if (options.q !== "") {
      query = query.or(
        matchingCategoryIds.length > 0
          ? `note.ilike.%${options.q}%,category_id.in.(${matchingCategoryIds.join(",")})`
          : `note.ilike.%${options.q}%`,
      );
    }
    return query;
  };

  // Names of every category, switched off ones too, so old entries keep their name.
  const categoriesQuery = supabase.from("ledger_categories").select("id, kind, name, is_active").order("name");
  const needle = options.q.toLowerCase();
  const [categoryRows, entries, totals] = await Promise.all([
    categoriesQuery,
    options.q === ""
      ? buildEntries([])
      : Promise.resolve(categoriesQuery).then((c) =>
          buildEntries((c.data ?? []).filter((x) => x.name.toLowerCase().includes(needle)).map((x) => x.id)),
        ),
    // Totals come from one database query, however many entries there are.
    supabase.rpc("ledger_totals", {
      ...(monthKey === null ? {} : { p_from: monthStart(monthKey), p_to: monthStart(shiftMonth(monthKey, 1)) }),
    }),
  ]);
  if (categoryRows.error) return { ok: false, error: friendlyError(categoryRows.error).message };
  const names = new Map(categoryRows.data.map((c) => [c.id, c.name]));
  if (entries.error) return { ok: false, error: friendlyError(entries.error).message };
  if (totals.error) return { ok: false, error: friendlyError(totals.error).message };
  const income = Number(totals.data[0]?.income ?? 0);
  const expense = Number(totals.data[0]?.expense ?? 0);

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
