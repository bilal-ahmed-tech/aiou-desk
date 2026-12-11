import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatRupees } from "@/lib/format";
import type { MonthSummary } from "@/lib/dashboard-mappers";
import { formatMonth } from "@/lib/months";

const HEAD = "text-xs font-medium tracking-wide text-muted-foreground uppercase";
const HEAD_RIGHT = `${HEAD} text-right`;
const MONEY = "text-right font-mono tabular-nums";

function tone(value: number): string {
  if (value > 0) return "text-success-700 dark:text-success-300";
  if (value < 0) return "text-danger-700 dark:text-danger-300";
  return "";
}

/**
 * Every month in one table, newest first, with the total underneath.
 * Commission and net columns are left out when the database does not send them.
 */
export function MonthlyReport({
  months,
  total,
  selected,
  className = "",
  actionHref,
  actionLabel = "Full reports",
}: {
  months: readonly MonthSummary[];
  total: MonthSummary;
  selected: string | null;
  className?: string;
  /** Where the fuller report lives, when one exists for this role. */
  actionHref?: string | undefined;
  actionLabel?: string;
}) {
  const showCommission = total.commissionEarned !== null;

  return (
    <section aria-labelledby="monthly-heading" className={`space-y-3 ${className}`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="monthly-heading" className="text-sm font-semibold text-foreground">
          Month by month
        </h2>
        {actionHref ? (
          <Link
            href={actionHref}
            className="inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-2 transition-colors hover:underline focus-visible:underline cursor-pointer"
          >
            {actionLabel}
            <ArrowRight aria-hidden="true" className="size-3" />
          </Link>
        ) : null}
      </div>
      <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-card shadow-card">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className={`${HEAD} pl-4`}>Month</TableHead>
              {showCommission ? <TableHead className={HEAD_RIGHT}>Commission</TableHead> : null}
              <TableHead className={HEAD_RIGHT}>Collected</TableHead>
              <TableHead className={HEAD_RIGHT}>Other income</TableHead>
              <TableHead className={HEAD_RIGHT}>Expenses</TableHead>
              {showCommission ? <TableHead className={`${HEAD_RIGHT} pr-4`}>Net</TableHead> : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {months.map((month) => {
              const key = month.monthStart.slice(0, 7);
              const current = key === selected;
              return (
                <TableRow
                  key={key}
                  className={`h-9 ${current ? "bg-muted" : ""}`}
                  aria-current={current ? "true" : undefined}
                >
                  <TableCell className="pl-4">
                    <Link
                      href={`/?month=${key}`}
                      className="font-medium text-foreground underline-offset-2 transition-colors hover:text-primary hover:underline focus-visible:underline cursor-pointer"
                    >
                      {formatMonth(key)}
                    </Link>
                  </TableCell>
                  {showCommission ? (
                    <TableCell className={MONEY}>{formatRupees(month.commissionEarned ?? 0)}</TableCell>
                  ) : null}
                  <TableCell className={MONEY}>{formatRupees(month.collected)}</TableCell>
                  <TableCell className={MONEY}>{formatRupees(month.otherIncome)}</TableCell>
                  <TableCell className={MONEY}>{formatRupees(month.expenses)}</TableCell>
                  {showCommission ? (
                    <TableCell className={`${MONEY} pr-4 font-medium ${tone(month.net ?? 0)}`}>
                      {formatRupees(month.net ?? 0)}
                    </TableCell>
                  ) : null}
                </TableRow>
              );
            })}
          </TableBody>
          <TableFooter>
            <TableRow className="h-10 hover:bg-transparent">
              <TableCell className="pl-4 font-semibold">All months</TableCell>
              {showCommission ? (
                <TableCell className={`${MONEY} font-semibold`}>
                  {formatRupees(total.commissionEarned ?? 0)}
                </TableCell>
              ) : null}
              <TableCell className={`${MONEY} font-semibold`}>{formatRupees(total.collected)}</TableCell>
              <TableCell className={`${MONEY} font-semibold`}>{formatRupees(total.otherIncome)}</TableCell>
              <TableCell className={`${MONEY} font-semibold`}>{formatRupees(total.expenses)}</TableCell>
              {showCommission ? (
                <TableCell className={`${MONEY} pr-4 font-semibold ${tone(total.net ?? 0)}`}>
                  {formatRupees(total.net ?? 0)}
                </TableCell>
              ) : null}
            </TableRow>
          </TableFooter>
        </Table>
      </div>
    </section>
  );
}
