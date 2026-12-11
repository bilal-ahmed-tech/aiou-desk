import { StatusBadge } from "@/components/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatRupees } from "@/lib/format";
import type { Overview } from "@/lib/overview";
import { formatSession } from "@/lib/sessions";

const HEAD = "text-xs font-medium tracking-wide text-muted-foreground uppercase";
const HEAD_RIGHT = `${HEAD} text-right`;
const MONEY = "text-right font-mono tabular-nums";

/** The admissions added in the chosen month, newest first. */
export function MonthAdmissions({
  overview,
  monthLabel,
  className = "",
}: {
  overview: Overview;
  /** Null when no month is chosen: the newest admissions of all time. */
  monthLabel: string | null;
  className?: string;
}) {
  const hidden = overview.monthTotal - overview.monthRows.length;

  return (
    <section aria-labelledby="month-admissions-heading" className={`space-y-3 ${className}`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="month-admissions-heading" className="text-sm font-semibold text-foreground">
          {monthLabel === null ? "Latest admissions" : `Admissions added in ${monthLabel}`}
        </h2>
        <span className="text-xs text-muted-foreground tabular-nums">
          {overview.monthTotal} in total
        </span>
      </div>

      {overview.monthRows.length === 0 ? (
        <p className="rounded-xl border border-border bg-card px-4 py-4 text-sm text-muted-foreground shadow-card">
          {monthLabel === null ? "No admissions have been added yet." : `No admissions were added in ${monthLabel}.`}
        </p>
      ) : (
        <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-card shadow-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={`${HEAD} pl-4`}>Student</TableHead>
                <TableHead className={HEAD}>Programme</TableHead>
                <TableHead className={HEAD}>Session</TableHead>
                <TableHead className={HEAD}>Status</TableHead>
                <TableHead className={HEAD_RIGHT}>Fee due</TableHead>
                <TableHead className={HEAD_RIGHT}>Paid</TableHead>
                <TableHead className={`${HEAD_RIGHT} pr-4`}>Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {overview.monthRows.map((row) => (
                <TableRow key={row.id} className="h-9">
                  <TableCell className="pl-4 font-medium">{row.studentName}</TableCell>
                  <TableCell className="max-w-56 truncate text-muted-foreground">
                    {row.programmeName}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatSession(row.startSession)}</TableCell>
                  <TableCell>
                    <StatusBadge status={row.status} />
                  </TableCell>
                  <TableCell className={MONEY}>{formatRupees(row.totalDue)}</TableCell>
                  <TableCell className={MONEY}>{formatRupees(row.paid)}</TableCell>
                  <TableCell className={`${MONEY} pr-4 font-medium`}>
                    {formatRupees(row.balance)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {hidden > 0 ? (
            <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground tabular-nums">
              and {hidden} more
            </p>
          ) : null}
        </div>
      )}
    </section>
  );
}
