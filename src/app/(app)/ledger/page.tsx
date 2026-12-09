import type { Metadata } from "next";
import { AddEntry, VoidEntry } from "@/components/ledger/ledger-controls";
import { MonthSelect } from "@/components/dashboard/month-select";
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

export const metadata: Metadata = { title: "Income and expenses" };

const HEAD = "text-xs font-medium tracking-wide text-neutral-600 uppercase";

export default async function LedgerPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string | string[] }>;
}) {
  const [user, params] = await Promise.all([requireActiveUser(), searchParams]);
  const now = new Date();
  const currentKey = currentMonthKey(now);
  const asked = parseMonthKey(typeof params.month === "string" ? params.month : null, currentKey);
  const monthKey = asked > currentKey ? currentKey : asked;

  const result = await loadLedger(monthKey);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Income and expenses</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Money in or out that is not a student payment, for {formatMonth(monthKey)}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <MonthSelect monthKey={monthKey} currentKey={currentKey} basePath="/ledger" allMonths={false} />
          {result.ok ? <AddEntry categories={result.data.categories} today={todayInPakistan(now)} /> : null}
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
            <p className="rounded-lg border border-neutral-200 bg-card px-4 py-4 text-sm text-neutral-600">
              Nothing was added in {formatMonth(monthKey)}.
            </p>
          ) : (
            <div className="rounded-lg border border-neutral-200 bg-card">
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
                      <TableRow key={entry.id} className="h-9">
                        <TableCell className="pl-4">{formatDate(entry.entryDate)}</TableCell>
                        <TableCell>
                          {entry.categoryName}
                          <span className="ml-2 text-xs text-neutral-600">
                            {entry.kind === "income" ? "income" : "expense"}
                          </span>
                        </TableCell>
                        <TableCell className="max-w-64 truncate text-neutral-700">
                          {voided ? `Voided: ${entry.voidReason ?? ""}` : (entry.note ?? "")}
                        </TableCell>
                        <TableCell
                          className={`text-right font-mono tabular-nums ${voided ? "text-neutral-600 line-through" : "font-medium"}`}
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
