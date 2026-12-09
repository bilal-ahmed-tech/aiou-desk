import type { UserRole } from "@/data/labels";
import {
  ATTENTION_TEXT,
  mapAdvance,
  mapAiouFees,
  mapBalances,
  mapNextYear,
  mapNoNews,
  mapObjections,
  mapSummary,
  mapUnchecked,
  type AttentionItem,
  type AttentionKey,
  type MonthSummary,
} from "@/lib/dashboard-mappers";
import { friendlyError } from "@/lib/errors";
import { monthStart } from "@/lib/months";
import { createClient } from "@/lib/supabase/server";

/** How many people each "needs attention" list shows. */
const LIST_LIMIT = 5;

export interface AttentionList {
  key: AttentionKey;
  title: string;
  empty: string;
  /** How many people are in the list in total, not only the ones shown. */
  total: number;
  items: AttentionItem[];
}

export interface DashboardData {
  summary: MonthSummary;
  lists: AttentionList[];
}

export type DashboardResult = { ok: true; data: DashboardData } | { ok: false; error: string };

function list(
  key: AttentionKey,
  rows: readonly unknown[] | null,
  count: number | null,
  items: AttentionItem[],
): AttentionList {
  return {
    key,
    ...ATTENTION_TEXT[key],
    total: count ?? rows?.length ?? 0,
    items,
  };
}

/**
 * Loads the month summary and the "needs attention" lists for the dashboard.
 * The database decides what each role may see: an assistant gets no commission or net.
 */
export async function loadDashboard(monthKey: string, role: UserRole): Promise<DashboardResult> {
  const supabase = await createClient();

  const [summary, objections, unchecked, noNews, balances, nextYear, advance, aiouFees] = await Promise.all([
    supabase.rpc("dashboard_month", { p_month: monthStart(monthKey) }),
    supabase
      .from("attention_objections")
      .select("*", { count: "exact" })
      .order("days_open", { ascending: false })
      .limit(LIST_LIMIT),
    supabase
      .from("attention_unchecked")
      .select("*", { count: "exact" })
      .order("confirmed_on", { ascending: true })
      .limit(LIST_LIMIT),
    supabase
      .from("attention_no_news")
      .select("*", { count: "exact" })
      .order("days_waiting", { ascending: false })
      .limit(LIST_LIMIT),
    supabase
      .from("attention_balances")
      .select("*", { count: "exact" })
      .order("due_now", { ascending: false })
      .limit(LIST_LIMIT),
    supabase
      .from("attention_next_year")
      .select("*", { count: "exact" })
      .order("sessions_away", { ascending: true })
      .limit(LIST_LIMIT),
    supabase
      .from("attention_advance")
      .select("*", { count: "exact" })
      .order("start_session", { ascending: true })
      .limit(LIST_LIMIT),
    // Only the owner has anything to confirm, so an assistant never asks.
    role === "owner"
      ? supabase
          .from("attention_aiou_fees")
          .select("*", { count: "exact" })
          .order("student_name", { ascending: true })
          .limit(LIST_LIMIT)
      : Promise.resolve(null),
  ]);

  const failure = [summary, objections, unchecked, noNews, balances, nextYear, advance, aiouFees].find(
    (result) => result !== null && result.error !== null,
  );
  if (failure?.error) {
    return { ok: false, error: friendlyError(failure.error).message };
  }

  const summaryRow = summary.data?.[0];
  if (!summaryRow) {
    return { ok: false, error: "The monthly summary could not be loaded." };
  }

  const lists: AttentionList[] = [
    list("objections", objections.data, objections.count, mapObjections(objections.data ?? [])),
    list("unchecked", unchecked.data, unchecked.count, mapUnchecked(unchecked.data ?? [])),
    list("no_news", noNews.data, noNews.count, mapNoNews(noNews.data ?? [])),
    list("balances", balances.data, balances.count, mapBalances(balances.data ?? [])),
    list("next_year", nextYear.data, nextYear.count, mapNextYear(nextYear.data ?? [])),
    list("advance", advance.data, advance.count, mapAdvance(advance.data ?? [])),
  ];
  if (aiouFees !== null) {
    lists.push(list("aiou_fees", aiouFees.data, aiouFees.count, mapAiouFees(aiouFees.data ?? [])));
  }

  return { ok: true, data: { summary: mapSummary(summaryRow), lists } };
}
