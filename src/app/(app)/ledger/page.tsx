import type { Metadata } from "next";
import { Wallet } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { AddEntry, VoidEntry } from "@/components/ledger/ledger-controls";
import { ManageCategories, type ManagedCategory } from "@/components/ledger/manage-categories";
import { LedgerMonthSelect } from "@/components/ledger/ledger-month-select";
import { StatTile } from "@/components/dashboard/stat-tile";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireActiveUser } from "@/lib/auth";
import { formatDate, formatRupees, todayInPakistan } from "@/lib/format";
import { loadLedger } from "@/lib/ledger";
import { currentMonthKey, formatMonth, parseMonthKey } from "@/lib/months";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Income and expenses" };

const HEAD = "text-xs font-medium tracking-wide text-muted-foreground uppercase";

export default async function LedgerPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string | string[] }>;
}) {
  const [user, params] = await Promise.all([requireActiveUser(), searchParams]);
  const now = new Date();
  const currentKey = currentMonthKey(now);
  const asked = typeof params.month === "string" ? params.month : null;
  // "all" shows every month together; anything else is one month, capped at the current one.
  const parsed = asked === "all" ? null : parseMonthKey(asked, currentKey);
  const monthKey = parsed !== null && parsed > currentKey ? currentKey : parsed;

  const result = await loadLedger(monthKey);

  // The owner also sees switched-off categories so they can manage the list.
  let managedCategories: ManagedCategory[] = [];
  if (user.role === "owner") {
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
    <div className="space-y-6 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-300">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Income and expenses</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Money in or out that is not a student payment
            {monthKey === null ? ", for all time." : `, for ${formatMonth(monthKey)}.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <LedgerMonthSelect monthKey={monthKey} currentKey={currentKey} />
          {result.ok ? <AddEntry categories={result.data.categories} today={todayInPakistan(now)} /> : null}
          {user.role === "owner" ? <ManageCategories categories={managedCategories} /> : null}
        </div>
      </header>

      {!result.ok ? (
        <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
          {result.error}
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <StatTile label="Other income" value={formatRupees(result.data.income)} />
            <StatTile label="Expenses" value={formatRupees(result.data.expense)} />
            <StatTile
              label="Difference"
              value={formatRupees(result.data.income - result.data.expense)}
              tone={result.data.income - result.data.expense >= 0 ? "positive" : "negative"}
            />
          </div>

          {result.data.entries.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title={monthKey === null ? "No entries yet" : `Nothing in ${formatMonth(monthKey)}`}
              action={
                <AddEntry categories={result.data.categories} today={todayInPakistan(now)} />
              }
            >
              Record rent, fuel, printing or any other money in or out that is not a student payment.
            </EmptyState>
          ) : (
            <div className="rounded-lg border border-border bg-card">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className={`${HEAD} pl-4`}>Date</TableHead>
                    <TableHead className={HEAD}>Category</TableHead>
                    <TableHead className={HEAD}>Note</TableHead>
                    <TableHead className={`${HEAD} text-right`}>Amount</TableHead>
                    {user.role === "owner" ? (
                      <TableHead className="w-16 pr-4">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    ) : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.data.entries.map((entry) => {
                    const voided = entry.status === "voided";
                    return (
                      <TableRow key={entry.id} className="h-9 hover:bg-muted/30 transition-colors">
                        <TableCell className="pl-4">{formatDate(entry.entryDate)}</TableCell>
                        <TableCell>
                          {entry.categoryName}
                          <span className="ml-2 text-xs text-muted-foreground">
                            {entry.kind === "income" ? "income" : "expense"}
                          </span>
                          {voided ? (
                            <span className="ml-2 rounded-sm bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                              Cancelled
                            </span>
                          ) : null}
                        </TableCell>
                        <TableCell className="max-w-64 truncate text-neutral-700">
                          {voided ? `Voided: ${entry.voidReason ?? ""}` : (entry.note ?? "")}
                        </TableCell>
                        <TableCell
                          className={`text-right font-mono tabular-nums ${voided ? "text-muted-foreground line-through" : "font-medium"}`}
                        >
                          {entry.kind === "expense" ? "−" : ""}
                          {formatRupees(entry.amount)}
                        </TableCell>
                        {user.role === "owner" ? (
                          <TableCell className="pr-4 text-right">
                            {voided ? null : <VoidEntry entryId={entry.id} label={`${entry.categoryName} ${formatRupees(entry.amount)}`} />}
                          </TableCell>
                        ) : null}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
