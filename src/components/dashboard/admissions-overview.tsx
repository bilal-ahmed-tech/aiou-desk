import { StatusBadge } from "@/components/status-badge";
import { ADMISSION_STATUSES } from "@/data/labels";
import { formatNumber } from "@/lib/format";
import type { Overview } from "@/lib/overview";

/** Every student and every admission, by status. It does not change with the month. */
export function AdmissionsOverview({
  overview,
  className = "",
}: {
  overview: Overview;
  className?: string;
}) {
  return (
    <section aria-labelledby="overview-heading" className={`space-y-3 ${className}`}>
      <h2 id="overview-heading" className="text-sm font-semibold text-foreground">
        All admissions
      </h2>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border shadow-card sm:grid-cols-3 lg:grid-cols-6">
        <Cell label={<span className="text-sm text-muted-foreground">Students</span>}>
          {formatNumber(overview.students)}
        </Cell>
        {ADMISSION_STATUSES.map((status) => (
          <Cell key={status.value} label={<StatusBadge status={status.value} />}>
            {formatNumber(overview.statusCounts[status.value])}
          </Cell>
        ))}
      </dl>
    </section>
  );
}

function Cell({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-2 bg-card p-4">
      <dt>{label}</dt>
      <dd className="font-mono text-xl font-semibold tabular-nums text-foreground">{children}</dd>
    </div>
  );
}
