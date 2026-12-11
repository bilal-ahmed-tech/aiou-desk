import Link from "next/link";
import {
  BadgeCheck,
  CalendarClock,
  CircleX,
  ClipboardCheck,
  Hourglass,
  MailWarning,
  MessageSquareWarning,
  ReceiptText,
  Rocket,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { AttentionKey } from "@/lib/dashboard-mappers";
import type { AttentionList } from "@/lib/dashboard";
import { formatNumber } from "@/lib/format";
import type { StatusCounts } from "@/lib/overview";

/**
 * Icon and short label for each "needs attention" list. The counts come from
 * the same attention_* views the panel below uses, so an assistant never sees
 * a commission-related chip (the database leaves that list out for them).
 */
const ATTENTION_META: Record<AttentionKey, { label: string; icon: LucideIcon }> = {
  objections: { label: "Open objections", icon: MessageSquareWarning },
  unchecked: { label: "Awaiting check", icon: ClipboardCheck },
  no_news: { label: "No news from AIOU", icon: MailWarning },
  balances: { label: "Balances due", icon: Wallet },
  next_year: { label: "Next-year fees", icon: CalendarClock },
  advance: { label: "Advance opening soon", icon: Rocket },
  aiou_fees: { label: "AIOU fees to confirm", icon: ReceiptText },
};

/** Where each kind of count is handled. Attention chips jump to the panel. */
const ATTENTION_HREF: Partial<Record<AttentionKey, string>> = {
  balances: "/students",
};

/** Pipeline statuses, shown next to the attention counts. */
const STATUS_CHIPS = [
  { status: "in_process", label: "In process", icon: Hourglass },
  { status: "confirmed", label: "Confirmed", icon: BadgeCheck },
  { status: "cancelled", label: "Cancelled", icon: CircleX },
] as const;

/**
 * The "how many of each" strip: every attention category with its total —
 * including the calm zeros the panel only summarises — plus the pipeline
 * status counts. One glance answers "3 objections, 2 awaiting check, 5
 * balances due" without opening anything.
 */
export function StatusOverview({
  lists,
  statusCounts,
  className = "",
}: {
  lists: readonly AttentionList[];
  /** Overall admission counts by status. Absent when the overview failed. */
  statusCounts?: StatusCounts | undefined;
  className?: string;
}) {
  return (
    <section aria-labelledby="status-heading" className={className}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="status-heading" className="text-sm font-semibold text-foreground">
          At a glance
        </h2>
        <p className="text-xs text-muted-foreground">
          Attention counts are as of today; statuses cover every admission.
        </p>
      </div>
      <ul className="mt-3 flex flex-wrap gap-2">
        {lists.map((list) => {
          const meta = ATTENTION_META[list.key];
          const Icon = meta.icon;
          const clear = list.total === 0;
          const href = ATTENTION_HREF[list.key] ?? "#attention";
          return (
            <li key={list.key}>
              <Link
                href={href}
                aria-label={`${meta.label}: ${list.total}. ${clear ? "Nothing to do" : "Needs attention"}`}
                className="group flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 shadow-card transition-colors hover:border-primary/40 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 cursor-pointer"
              >
                <Icon
                  aria-hidden="true"
                  className={`size-4 shrink-0 ${
                    clear
                      ? "text-muted-foreground"
                      : "text-warning-700 dark:text-warning-300"
                  }`}
                />
                <span className="text-xs text-muted-foreground transition-colors group-hover:text-foreground">
                  {meta.label}
                </span>
                <span
                  className={`text-sm font-semibold tabular-nums ${
                    clear ? "text-muted-foreground" : "text-foreground"
                  }`}
                >
                  {formatNumber(list.total)}
                </span>
              </Link>
            </li>
          );
        })}
        {statusCounts
          ? STATUS_CHIPS.map(({ status, label, icon: Icon }) => {
              const count = statusCounts[status];
              const muted = status === "cancelled";
              return (
                <li key={status}>
                  <Link
                    href="/students"
                    aria-label={`${label}: ${count}`}
                    className="group flex items-center gap-2 rounded-lg border border-dashed border-border bg-transparent px-3 py-2 transition-colors hover:border-primary/40 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 cursor-pointer"
                  >
                    <Icon
                      aria-hidden="true"
                      className="size-4 shrink-0 text-muted-foreground"
                    />
                    <span className="text-xs text-muted-foreground transition-colors group-hover:text-foreground">
                      {label}
                    </span>
                    <span
                      className={`text-sm font-semibold tabular-nums ${
                        muted || count === 0 ? "text-muted-foreground" : "text-foreground"
                      }`}
                    >
                      {formatNumber(count)}
                    </span>
                  </Link>
                </li>
              );
            })
          : null}
      </ul>
    </section>
  );
}
