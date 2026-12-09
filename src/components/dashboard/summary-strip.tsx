import { StatTile, type Tone } from "@/components/dashboard/stat-tile";
import { formatRupees } from "@/lib/format";
import { plural, type MonthSummary } from "@/lib/dashboard-mappers";

function signTone(value: number): Tone {
  if (value > 0) return "positive";
  if (value < 0) return "negative";
  return "default";
}

/**
 * The money for all months, or for the chosen month. Net is the one big figure.
 * Commission and net are left out completely when the database does not send them
 * (an assistant, unless the owner allowed it), so there is nothing to hide.
 */
export function SummaryStrip({
  summary,
  period,
}: {
  summary: MonthSummary;
  period: "overall" | "month";
}) {
  const when = period === "overall" ? "in all months" : "this month";
  const { commissionEarned, net } = summary;
  // Owner: three tiles on the first row, two on the second. Assistant: two and two.
  const top = commissionEarned === null ? "xl:col-span-3" : "xl:col-span-2";

  return (
    <div className="space-y-3">
      {net === null ? null : (
        <StatTile
          size="large"
          label="Net"
          value={formatRupees(net)}
          tone={signTone(net)}
          hint="Commission earned, plus other income, minus expenses."
        />
      )}

      <div className="grid grid-cols-6 gap-3">
        {commissionEarned === null ? null : (
          <div className={`col-span-6 sm:col-span-3 ${top}`}>
            <StatTile
              label="Commission earned"
              value={formatRupees(commissionEarned)}
              tone={signTone(commissionEarned)}
              hint={
                summary.commissionUnknown > 0
                  ? `${plural(summary.commissionUnknown, "confirmed admission")} still ${
                      summary.commissionUnknown === 1 ? "has" : "have"
                    } no AIOU fee, so this is not complete.`
                  : `From admissions confirmed ${when}.`
              }
            />
          </div>
        )}
        <div className={`col-span-6 sm:col-span-3 ${top}`}>
          <StatTile
            label="Collected"
            value={formatRupees(summary.collected)}
            hint={`Received ${when}. Challans students paid to AIOU are not counted.`}
          />
        </div>
        <div className={`col-span-6 sm:col-span-3 ${top}`}>
          <StatTile label="Other income" value={formatRupees(summary.otherIncome)} />
        </div>
        <div className="col-span-6 sm:col-span-3">
          <StatTile label="Expenses" value={formatRupees(summary.expenses)} />
        </div>
        <div className={`col-span-6 ${commissionEarned === null ? "sm:col-span-3" : ""} xl:col-span-3`}>
          <StatTile
            label="Still to collect"
            value={formatRupees(summary.stillToCollect)}
            hint="Open balances on every admission, not only this month's."
          />
        </div>
      </div>
    </div>
  );
}
