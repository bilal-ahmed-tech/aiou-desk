import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Suspense } from "react";
import { AdmissionsOverview } from "@/components/dashboard/admissions-overview";
import { BackupBanner } from "@/components/dashboard/backup-banner";
import { AttentionCard } from "@/components/dashboard/attention-card";
import { MonthAdmissions } from "@/components/dashboard/month-admissions";
import { MonthlyReport } from "@/components/dashboard/monthly-report";
import { MonthSelect } from "@/components/dashboard/month-select";
import { MonthSwitcher } from "@/components/dashboard/month-switcher";
import { SummaryStrip } from "@/components/dashboard/summary-strip";
import { buttonVariants } from "@/components/ui/button";
import { requireActiveUser } from "@/lib/auth";
import { loadDashboard } from "@/lib/dashboard";
import { sumMonths } from "@/lib/dashboard-mappers";
import { currentMonthKey, formatMonth, parseMonthKey } from "@/lib/months";
import { loadOverview } from "@/lib/overview";

export const metadata: Metadata = { title: "Dashboard" };

function ErrorNote({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-700 dark:text-danger-300"
    >
      {children}
    </p>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string | string[] }>;
}) {
  const [user, params] = await Promise.all([requireActiveUser(), searchParams]);

  const currentKey = currentMonthKey(new Date());
  // With no month in the address the dashboard shows every month together.
  const asked = typeof params.month === "string" ? parseMonthKey(params.month, "") : "";
  // There is nothing to show for a month that has not started.
  const monthKey = asked === "" ? null : asked > currentKey ? currentKey : asked;
  const monthLabel = monthKey === null ? null : formatMonth(monthKey);

  const [dashboard, overview] = await Promise.all([
    loadDashboard(user.role),
    loadOverview(monthKey),
  ]);

  const months = dashboard.ok ? dashboard.data.months : [];
  const total = sumMonths(months);
  const shown =
    monthKey === null
      ? total
      : (months.find((month) => month.monthStart.slice(0, 7) === monthKey) ?? {
          ...total,
          commissionEarned: total.commissionEarned === null ? null : 0,
          commissionUnknown: 0,
          collected: 0,
          otherIncome: 0,
          expenses: 0,
          net: total.net === null ? null : 0,
        });

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-sm text-neutral-600">
            {monthLabel === null
              ? "Every month together. Pick a month to narrow it down. Needs attention is as of today."
              : `Money is for ${monthLabel}. Needs attention is as of today.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {monthKey === null ? null : <MonthSwitcher monthKey={monthKey} currentKey={currentKey} />}
          <MonthSelect monthKey={monthKey} currentKey={currentKey} />
          <Link href="/enrolments/new" className={buttonVariants({ size: "lg" })}>
            <Plus aria-hidden="true" />
            New enrolment
          </Link>
        </div>
      </header>

      {user.role === "owner" ? (
        <Suspense fallback={null}>
          <BackupBanner />
        </Suspense>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <section aria-labelledby="summary-heading" className="space-y-3">
            <h2 id="summary-heading" className="text-sm font-semibold">
              {monthLabel ?? "All months"}
            </h2>
            {dashboard.ok ? (
              <SummaryStrip summary={shown} period={monthLabel === null ? "overall" : "month"} />
            ) : (
              <ErrorNote>{dashboard.error}</ErrorNote>
            )}
          </section>

          {overview.ok ? (
            <>
              <AdmissionsOverview overview={overview.data} />
              {dashboard.ok ? (
                <MonthlyReport months={months} total={total} selected={monthKey} />
              ) : null}
              <MonthAdmissions overview={overview.data} monthLabel={monthLabel} />
            </>
          ) : (
            <ErrorNote>{overview.error}</ErrorNote>
          )}
        </div>

        <section aria-labelledby="attention-heading" className="space-y-3">
          <h2 id="attention-heading" className="text-sm font-semibold">
            Needs attention
          </h2>
          {dashboard.ok ? (
            dashboard.data.lists.map((list) => <AttentionCard key={list.key} list={list} />)
          ) : (
            <ErrorNote>{dashboard.error}</ErrorNote>
          )}
        </section>
      </div>
    </div>
  );
}
