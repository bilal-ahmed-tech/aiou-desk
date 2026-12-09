import Link from "next/link";
import { formatMonth, shiftMonth } from "@/lib/months";

const LINK_CLASS =
  "rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-700 hover:bg-neutral-100";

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
      <span className="px-2 text-sm font-medium">{formatMonth(monthKey)}</span>
      {canGoNext ? (
        <Link href={`/?month=${next}`} className={LINK_CLASS} aria-label="Next month">
          {formatMonth(next)} →
        </Link>
      ) : (
        <span
          className="rounded-md border border-neutral-200 px-3 py-1.5 text-sm text-neutral-500"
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
