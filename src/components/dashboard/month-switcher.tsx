import Link from "next/link";
import { formatMonth, shiftMonth } from "@/lib/months";

const LINK_CLASS =
  "inline-flex min-h-11 items-center rounded-md border border-border px-3 text-sm font-medium text-foreground transition-colors duration-150 hover:border-muted-foreground/40 hover:bg-muted focus-visible:border-ring focus-visible:outline-none";

/** Previous and next month links. You cannot go past the current month. */
export function MonthSwitcher({ monthKey, currentKey }: { monthKey: string; currentKey: string }) {
  const previous = shiftMonth(monthKey, -1);
  const next = shiftMonth(monthKey, 1);
  const canGoNext = next <= currentKey;

  return (
    <nav aria-label="Month" className="flex items-center gap-2">
      <Link href={`/?month=${previous}`} className={LINK_CLASS} aria-label="Previous month">
        ← {formatMonth(previous)}
      </Link>
      <span className="px-2 text-sm font-medium text-foreground">{formatMonth(monthKey)}</span>
      {canGoNext ? (
        <Link href={`/?month=${next}`} className={LINK_CLASS} aria-label="Next month">
          {formatMonth(next)} →
        </Link>
      ) : (
        <span
          className="inline-flex min-h-11 items-center rounded-md border border-border px-3 text-sm text-muted-foreground"
          aria-disabled="true"
        >
          This month
        </span>
      )}
      <Link href="/" className={LINK_CLASS}>
        All months
      </Link>
    </nav>
  );
}
