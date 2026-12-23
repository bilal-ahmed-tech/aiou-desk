import Link from "next/link";
import { ArrowRight, Banknote, CircleCheck, MessageSquareWarning, ReceiptText } from "lucide-react";
import { formatDate, formatRupees } from "@/lib/format";
import type { ActivityEvent, ActivityResult } from "@/lib/dashboard-activity";

/**
 * The newest payments and objection changes across every admission. The feed
 * is identical for owner and assistant: payments are not hidden from staff.
 */
export function RecentActivity({
  result,
  className = "",
}: {
  result: ActivityResult;
  className?: string;
}) {
  return (
    <section aria-labelledby="activity-heading" className={`flex h-full flex-col gap-3 ${className}`}>
      <header className="flex items-center justify-between gap-3">
        <h2 id="activity-heading" className="text-base font-semibold tracking-tight">
          Recent activity
        </h2>
        <Link
          href="/payments"
          className="inline-flex min-h-6 cursor-pointer items-center gap-1 text-xs font-medium text-primary-text underline-offset-2 transition-colors hover:underline focus-visible:underline"
        >
          All payments
          <ArrowRight aria-hidden="true" className="size-3" />
        </Link>
      </header>

      <div className="flex flex-1 flex-col rounded-xl border border-border bg-card shadow-card">
        {!result.ok ? (
          <p
            role="alert"
            className="m-4 rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-700 dark:text-danger-300"
          >
            {result.error}
          </p>
        ) : result.data.feed.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-8 text-center">
            <ReceiptText aria-hidden="true" className="size-7 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">No payments yet</p>
            <p className="text-sm text-muted-foreground">
              Payments you record will show up here.
            </p>
          </div>
        ) : (
          <ol className="divide-y divide-border">
            {result.data.feed.map((event) => (
              <ActivityRow key={`${event.kind}-${event.id}`} event={event} />
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

function ActivityRow({ event }: { event: ActivityEvent }) {
  const isPayment = event.kind === "payment";
  const Icon =
    event.kind === "payment"
      ? Banknote
      : event.kind === "objection_resolved"
        ? CircleCheck
        : MessageSquareWarning;
  const iconTone = isPayment
    ? "bg-primary/10 text-primary-text"
    : event.kind === "objection_resolved"
      ? "bg-success-50 text-success-700 dark:text-success-300"
      : "bg-warning-50 text-warning-800 dark:text-warning-300";

  return (
    <li className="flex cursor-pointer items-start gap-3 px-4 py-3 transition-colors duration-150 hover:bg-muted/60">
      <span
        className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full ${iconTone}`}
        aria-hidden="true"
      >
        <Icon className="size-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm">
          {event.admissionId ? (
            <Link
              href={`/admissions/${event.admissionId}`}
              className="cursor-pointer font-medium text-foreground underline-offset-2 transition-colors hover:text-primary-text hover:underline focus-visible:underline"
            >
              {event.studentName || "Unknown student"}
              <span className="sr-only">, open admission</span>
            </Link>
          ) : (
            <span className="font-medium text-foreground">
              {event.studentName || "Unknown student"}
            </span>
          )}
          <span className="text-muted-foreground"> {event.text}</span>
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
          {formatDate(event.occurredAt)}
        </p>
        {event.kind === "payment" ? (
          <p className="mt-1 font-mono text-sm font-semibold text-foreground tabular-nums sm:hidden">
            {formatRupees(event.amount)}
          </p>
        ) : null}
      </div>
      {event.kind === "payment" ? (
        <span className="hidden shrink-0 pt-0.5 font-mono text-sm font-semibold text-foreground tabular-nums sm:inline">
          {formatRupees(event.amount)}
        </span>
      ) : null}
    </li>
  );
}
