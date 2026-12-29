import type { Metadata } from "next";
import { cache, Suspense } from "react";
import { PhoneList, PhoneRow } from "@/components/phone-rows";
import { Wallet } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { AddEntry, VoidEntry } from "@/components/ledger/ledger-controls";
import { ManageCategories, type ManagedCategory } from "@/components/ledger/manage-categories";
import { LedgerMonthSelect } from "@/components/ledger/ledger-month-select";
import { FilterChips } from "@/components/search/filter-chips";
import { LiveSearch } from "@/components/search/live-search";
import { Pagination } from "@/components/search/pagination";
import { StatTile } from "@/components/dashboard/stat-tile";
import { Block, TableCardSkeleton } from "@/components/skeletons";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireActiveUser, type ActiveUser } from "@/lib/auth";
import { formatDate, formatRupees, todayInPakistan } from "@/lib/format";
import { LEDGER_PER_PAGE, loadLedger } from "@/lib/ledger";
import { currentMonthKey, formatMonth, parseMonthKey } from "@/lib/months";
import { createClient } from "@/lib/supabase/server";
import { cleanSearch } from "@/lib/students";

const KIND_OPTIONS = [
  { value: "all", label: "All" },
  { value: "income", label: "Income" },
  { value: "expense", label: "Expenses" },
] as const;

export const metadata: Metadata = { title: "Income and expenses" };

const HEAD = "text-xs font-medium tracking-wide text-muted-foreground uppercase";

/** Asked for by the figures, the table and the buttons; this makes it one database call per request. */
const loadLedgerOnce = cache((monthKey: string | null, page: number, q: string, kind: Kind) =>
  loadLedger(monthKey, { page, q, kind }),
);

type Kind = (typeof KIND_OPTIONS)[number]["value"];
type Ask = { monthKey: string | null; rawMonth: string; q: string; kind: Kind; page: number };

export default async function LedgerPage({
  searchParams,
}: {
  searchParams: Promise<{
    month?: string | string[];
    q?: string | string[];
    kind?: string | string[];
    page?: string | string[];
  }>;
}) {
  const [user, params] = await Promise.all([requireActiveUser(), searchParams]);
  const now = new Date();
  const currentKey = currentMonthKey(now);
  const asked = typeof params.month === "string" ? params.month : null;
  // "all" shows every month together; anything else is one month, capped at the current one.
  const parsed = asked === "all" ? null : parseMonthKey(asked, currentKey);
  const monthKey = parsed !== null && parsed > currentKey ? currentKey : parsed;

  const q = cleanSearch(typeof params.q === "string" ? params.q : "");
  const kind: Kind = KIND_OPTIONS.find((o) => o.value === params.kind)?.value ?? "all";
  const askedPage = Number(typeof params.page === "string" ? params.page : "1");
  const page = Number.isInteger(askedPage) && askedPage >= 1 && askedPage <= 10_000 ? askedPage : 1;
  const ask: Ask = { monthKey, rawMonth: typeof params.month === "string" ? params.month : "", q, kind, page };

  // The title, the month and the buttons' places are ready at once; the figures, the buttons and the table fill in when the data is.
  return (
    <div className="space-y-6 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-300 motion-safe:ease-out-quint">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1 basis-60">
          <h1 className="text-xl font-semibold tracking-tight">Income and expenses</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Money in or out that is not a student payment
            {monthKey === null ? ", for all time." : `, for ${formatMonth(monthKey)}.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <LedgerMonthSelect monthKey={monthKey} currentKey={currentKey} />
          <Suspense
            fallback={
              <>
                <Block className="h-9 w-[114px]" />
                {user.role === "owner" ? <Block className="h-9 w-[155px]" /> : null}
              </>
            }
          >
            <LedgerActions ask={ask} role={user.role} today={todayInPakistan(now)} />
          </Suspense>
        </div>
      </header>

      <Suspense
        fallback={
          <>
            <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
              <Block className="h-20" />
              <Block className="h-20" />
              <Block className="h-20 max-[379px]:hidden lg:block" />
            </div>
            <TableCardSkeleton rows={8} label="Loading entries" />
          </>
        }
      >
        <LedgerBody ask={ask} role={user.role} today={todayInPakistan(now)} />
      </Suspense>
    </div>
  );
}

/** The buttons that need the categories (the owner also sees switched-off ones, to manage the list). */
async function LedgerActions({ ask, role, today }: { ask: Ask; role: ActiveUser["role"]; today: string }) {
  const result = await loadLedgerOnce(ask.monthKey, ask.page, ask.q, ask.kind);
  let managedCategories: ManagedCategory[] = [];
  if (role === "owner") {
    const supabase = await createClient();
    const { data } = await supabase
      .from("ledger_categories")
      .select("id, kind, name, is_active")
      .order("kind", { ascending: false })
      .order("name");
    managedCategories = (data ?? []).map((c) => ({
      id: c.id,
      kind: c.kind,
      name: c.name,
      isActive: c.is_active,
    }));
  }
  return (
    <>
      {result.ok ? <AddEntry categories={result.data.categories} today={today} /> : null}
      {role === "owner" ? <ManageCategories categories={managedCategories} /> : null}
    </>
  );
}

async function LedgerBody({ ask, role, today }: { ask: Ask; role: ActiveUser["role"]; today: string }) {
  const { monthKey, rawMonth, q, kind, page } = ask;
  const result = await loadLedgerOnce(monthKey, page, q, kind);
  const shownEntries = result.ok ? result.data.entries : [];
  const pages = result.ok ? Math.max(1, Math.ceil(result.data.matching / LEDGER_PER_PAGE)) : 1;
  const pageLink = (target: number) => {
    const next = new URLSearchParams();
    if (rawMonth !== "") next.set("month", rawMonth);
    if (q !== "") next.set("q", q);
    if (kind !== "all") next.set("kind", kind);
    if (target > 1) next.set("page", String(target));
    const text = next.toString();
    return text === "" ? "/ledger" : `/ledger?${text}`;
  };
  const filtering = q !== "" || kind !== "all";

  return (
    <>
      {!result.ok ? (
        <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
          {result.error}
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 lg:grid-cols-3">
            <StatTile label="Other income" value={formatRupees(result.data.income)} />
            <StatTile label="Expenses" value={formatRupees(result.data.expense)} />
            <StatTile
              label="Difference"
              value={formatRupees(result.data.income - result.data.expense)}
              tone={result.data.income - result.data.expense >= 0 ? "positive" : "negative"}
            />
          </div>

          {result.data.entries.length > 0 || filtering ? (
            <div className="space-y-3">
              <LiveSearch label="Search entries" placeholder="Category or note" initial={q} />
              <FilterChips
                label="Income or expenses"
                param="kind"
                options={KIND_OPTIONS}
                current={kind}
                basePath="/ledger"
                keep={{ month: rawMonth, q, kind: "" }}
              />
            </div>
          ) : null}

          {shownEntries.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title={
                filtering
                  ? "No entries match"
                  : monthKey === null
                    ? "No entries yet"
                    : `Nothing in ${formatMonth(monthKey)}`
              }
              action={
                filtering ? null : (
                  <AddEntry categories={result.data.categories} today={today} />
                )
              }
            >
              {filtering
                ? "Try different words, or show both income and expenses."
                : "Record rent, fuel, printing or any other money in or out that is not a student payment."}
            </EmptyState>
          ) : (
            <>
              <div className="rounded-lg border border-border bg-card">
                <PhoneList label="Income and expenses" until="lg">
                  {shownEntries.map((entry) => {
                    const voided = entry.status === "voided";
                    return (
                      <PhoneRow
                        key={entry.id}
                        title={
                          <>
                            {entry.categoryName}
                            <span className="ml-2 text-xs font-normal text-muted-foreground">
                              {entry.kind === "income" ? "income" : "expense"}
                            </span>
                            {voided ? (
                              <span className="ml-2 inline-block whitespace-nowrap rounded-sm bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                                Cancelled
                              </span>
                            ) : null}
                          </>
                        }
                        end={
                          <span className={voided ? "text-muted-foreground line-through" : "font-medium"}>
                            {entry.kind === "expense" ? "−" : ""}
                            {formatRupees(entry.amount)}
                          </span>
                        }
                        meta={
                          <>
                            {formatDate(entry.entryDate)}
                            {(voided ? `Cancelled: ${entry.voidReason ?? ""}` : (entry.note ?? "")) === ""
                              ? ""
                              : ` · ${voided ? `Cancelled: ${entry.voidReason ?? ""}` : (entry.note ?? "")}`}
                          </>
                        }
                      >
                        {role === "owner" && !voided ? (
                          <div className="mt-1">
                            <VoidEntry
                              entryId={entry.id}
                              label={`${entry.categoryName} ${formatRupees(entry.amount)}`}
                            />
                          </div>
                        ) : null}
                      </PhoneRow>
                    );
                  })}
                </PhoneList>
                <div className="hidden lg:block">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className={`${HEAD} pl-4`}>Date</TableHead>
                      <TableHead className={HEAD}>Category</TableHead>
                      <TableHead className={HEAD}>Note</TableHead>
                      <TableHead className={`${HEAD} text-right`}>Amount</TableHead>
                      {role === "owner" ? (
                        <TableHead className="w-16 pr-4">
                          <span className="sr-only">Actions</span>
                        </TableHead>
                      ) : null}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {shownEntries.map((entry) => {
                      const voided = entry.status === "voided";
                      return (
                        <TableRow
                          key={entry.id}
                          className="h-9 transition-colors hover:bg-muted/30"
                        >
                          <TableCell className="pl-4">{formatDate(entry.entryDate)}</TableCell>
                          <TableCell>
                            {entry.categoryName}
                            <span className="ml-2 text-xs text-muted-foreground">
                              {entry.kind === "income" ? "income" : "expense"}
                            </span>
                            {voided ? (
                              <span className="ml-2 inline-block whitespace-nowrap rounded-sm bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                                Cancelled
                              </span>
                            ) : null}
                          </TableCell>
                          <TableCell className="max-w-64 truncate text-neutral-700">
                            {voided ? `Cancelled: ${entry.voidReason ?? ""}` : (entry.note ?? "")}
                          </TableCell>
                          <TableCell
                            className={`text-right font-mono tabular-nums ${voided ? "text-muted-foreground line-through" : "font-medium"}`}
                          >
                            {entry.kind === "expense" ? "−" : ""}
                            {formatRupees(entry.amount)}
                          </TableCell>
                          {role === "owner" ? (
                            <TableCell className="pr-4 text-right">
                              {voided ? null : (
                                <VoidEntry
                                  entryId={entry.id}
                                  label={`${entry.categoryName} ${formatRupees(entry.amount)}`}
                                />
                              )}
                            </TableCell>
                          ) : null}
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
                </div>
              </div>
              <Pagination
                page={page}
                pages={pages}
                total={result.data.matching}
                singular="entry"
                plural="entries"
                hrefFor={pageLink}
              />
            </>
          )}
        </>
      )}
    </>
  );
}
