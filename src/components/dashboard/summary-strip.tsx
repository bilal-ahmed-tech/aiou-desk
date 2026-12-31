import { HandCoins, Landmark, Scale, TrendingUp, Wallet } from "lucide-react";
import { StatTile, type Tone } from "@/components/dashboard/stat-tile";
import { formatRupees } from "@/lib/format";
import { plural, type MonthSummary } from "@/lib/dashboard-mappers";
import { formatMonth } from "@/lib/months";

function signTone(value: number): Tone {
  if (value > 0) return "positive";
  if (value < 0) return "negative";
  return "default";
}

/** Short month name for delta notes: "2026-08-01" becomes "Aug". */
function shortMonth(monthStart: string): string {
  const key = monthStart.slice(0, 7);
  return formatMonth(key).split(" ")[0]?.slice(0, 3) ?? key;
}

/**
 * Percent change against the previous month, or null when there is nothing
 * honest to compare (no previous month, or it was zero).
 */
function deltaVsPrevious(
  current: number | null,
  previous: MonthSummary | null,
  pick: (month: MonthSummary) => number,
): { text: string; tone: Tone } | null {
  if (current === null || previous === null) return null;
  const before = pick(previous);
  if (before === 0) return null;
  const change = Math.round(((current - before) / Math.abs(before)) * 100);
  const sign = change > 0 ? "+" : change < 0 ? "−" : "";
  return {
    text: `${sign}${Math.abs(change)}% vs ${shortMonth(previous.monthStart)}`,
    tone: change > 0 ? "positive" : change < 0 ? "negative" : "default",
  };
}

/**
 * The money at a glance: "Still to collect" leads as the hero tile because it
 * is the balance the desk acts on; the three supporting tiles answer "what did
 * I earn". The owner sees commission and net; an assistant sees income and
 * expenses instead (the database sends no commission or net to them). When a
 * single month is chosen the collected figure — and commission/net for the
 * owner — carry an honest "vs last month" delta.
 */
export function SummaryStrip({
  summary,
  period,
  previous = null,
}: {
  summary: MonthSummary;
  period: "overall" | "month";
  /** The month before the chosen one, for deltas. Null for "all months". */
  previous?: MonthSummary | null;
}) {
  const when = period === "overall" ? "in all months" : "this month";
  const { commissionEarned, net } = summary;
  const owner = commissionEarned !== null;
  const collectedDelta =
    period === "month" ? deltaVsPrevious(summary.collected, previous, (m) => m.collected) : null;

  return (
    <div className="stagger grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 lg:grid-cols-4 [&>*:first-child]:col-span-full lg:[&>*:first-child]:col-span-1 min-[380px]:max-lg:[&>*:last-child]:col-span-full">
      <StatTile
        size="large"
        label="Still to collect"
        value={formatRupees(summary.stillToCollect)}
        hint="Open balances on every admission, as of today."
      />
      {owner ? (
        <StatTile
          icon={TrendingUp}
          label="Commission earned"
          value={formatRupees(commissionEarned)}
          tone={signTone(commissionEarned)}
          delta={
            period === "month"
              ? deltaVsPrevious(commissionEarned, previous, (m) => m.commissionEarned ?? 0)
              : null
          }
          hint={
            summary.commissionUnknown > 0
              ? `${plural(summary.commissionUnknown, "confirmed admission")} still ${
                  summary.commissionUnknown === 1 ? "has" : "have"
                } no AIOU fee, so this is not complete.`
              : `From admissions confirmed ${when}.`
          }
        />
      ) : null}
      <StatTile
        icon={HandCoins}
        label="Collected"
        value={formatRupees(summary.collected)}
        delta={collectedDelta}
        hint={`Received ${when}. Challans students paid to AIOU are not counted.`}
      />
      {owner ? (
        <StatTile
          icon={Scale}
          label="Net"
          value={formatRupees(net ?? 0)}
          tone={signTone(net ?? 0)}
          delta={
            period === "month" ? deltaVsPrevious(net, previous, (m) => m.net ?? 0) : null
          }
          hint="Commission earned, plus other income, minus expenses."
        />
      ) : (
        <>
          <StatTile
            icon={Landmark}
            label="Other income"
            value={formatRupees(summary.otherIncome)}
            hint="Not commission: fines, sales and the like."
          />
          <StatTile
            icon={Wallet}
            label="Expenses"
            value={formatRupees(summary.expenses)}
            hint={`Spent ${when}.`}
          />
        </>
      )}
    </div>
  );
}
