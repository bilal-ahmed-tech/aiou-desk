import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Suspense } from "react";
import { AdmissionsOverview } from "@/components/dashboard/admissions-overview";
import { AttentionPanel } from "@/components/dashboard/attention-panel";
import { BackupBanner } from "@/components/dashboard/backup-banner";
import { EmptyDashboard } from "@/components/dashboard/empty-state";
import { MonthAdmissions } from "@/components/dashboard/month-admissions";
import { MonthlyReport } from "@/components/dashboard/monthly-report";
import { MonthSelect } from "@/components/dashboard/month-select";
import { MonthSwitcher } from "@/components/dashboard/month-switcher";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import { StatusOverview } from "@/components/dashboard/status-overview";
import { SummaryStrip } from "@/components/dashboard/summary-strip";
import { buttonVariants } from "@/components/ui/button";
import { requireActiveUser } from "@/lib/auth";
import { loadActivity } from "@/lib/dashboard-activity";
import { loadDashboard } from "@/lib/dashboard";
import { sumMonths } from "@/lib/dashboard-mappers";
import { currentMonthKey, formatMonth, parseMonthKey } from "@/lib/months";
import { loadOverview } from "@/lib/overview";

export const metadata: Metadata = { title: "Dashboard" };

/** Parts of the page rise into place once, a beat apart. Reduced motion skips it. */
const ENTRANCE =
  "motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-300 motion-safe:fill-mode-both";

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

  const [dashboard, overview, activity] = await Promise.all([
    loadDashboard(user.role),
    loadOverview(monthKey),
    loadActivity(),
  ]);

  const months = dashboard.ok ? dashboard.data.months : [];
  // A brand-new account has nothing to show yet: one clear next step instead.
  const isNewAccount = overview.ok && overview.data.students === 0;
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
  // Months are newest first, so the month before the chosen one is next in
  // the list. Only a single chosen month gets "vs last month" deltas.
  const monthIndex =
    monthKey === null ? -1 : months.findIndex((month) => month.monthStart.slice(0, 7) === monthKey);
  const previous = monthIndex > 0 ? (months[monthIndex + 1] ?? null) : null;

  return (
    <div className="space-y-6">
      <header className={`flex flex-wrap items-end justify-between gap-x-6 gap-y-3 ${ENTRANCE}`}>
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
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
        <div className={`${ENTRANCE} delay-75`}>
          <Suspense fallback={null}>
            <BackupBanner />
          </Suspense>
        </div>
      ) : null}

      {isNewAccount ? (
        <div className={ENTRANCE}>
          <EmptyDashboard />
        </div>
      ) : null}

      {!isNewAccount ? (
        <section aria-labelledby="money-heading" className={`space-y-3 ${ENTRANCE} delay-100`}>
          <h2 id="money-heading" className="text-sm font-semibold text-foreground">
            {monthLabel ?? "All months"}
          </h2>
          {dashboard.ok ? (
            <SummaryStrip summary={shown} period={monthLabel === null ? "overall" : "month"} previous={previous} />
          ) : (
            <ErrorNote>{dashboard.error}</ErrorNote>
          )}
        </section>
      ) : null}

      {dashboard.ok ? (
        <StatusOverview
          lists={dashboard.data.lists}
          statusCounts={overview.ok ? overview.data.statusCounts : undefined}
          className={`${ENTRANCE} ${isNewAccount ? "delay-100" : "delay-150"}`}
        />
      ) : null}

      {/*
        On small screens the queue comes first: attention, then activity,
        then the money tables. On xl the money column takes the wide left
        track and the queue + feed stack on the right.
      */}
      {!isNewAccount ? (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-6 xl:col-start-2 xl:row-start-1 xl:self-start">
            <AttentionPanelWrap dashboard={dashboard} entrance={ENTRANCE} />
            <RecentActivity result={activity} className={`${ENTRANCE} delay-200`} />
          </div>

          <div className="min-w-0 space-y-6 xl:col-start-1 xl:row-start-1">
            {overview.ok ? (
              <>
                {dashboard.ok ? (
                  <MonthlyReport
                    months={months}
                    total={total}
                    selected={monthKey}
                    className={`${ENTRANCE} delay-150`}
                    actionHref={user.role === "owner" ? "/reports" : undefined}
                  />
                ) : null}
                <AdmissionsOverview overview={overview.data} className={`${ENTRANCE} delay-200`} />
                <MonthAdmissions
                  overview={overview.data}
                  monthLabel={monthLabel}
                  className={`${ENTRANCE} delay-300`}
                />
              </>
            ) : (
              <ErrorNote>{overview.error}</ErrorNote>
            )}
          </div>
        </div>
      ) : (
        <div className={`grid gap-6 ${ENTRANCE} delay-150`}>
          <div className="min-w-0">
            <AttentionPanelWrap dashboard={dashboard} entrance="" />
          </div>
        </div>
      )}
    </div>
  );
}

function AttentionPanelWrap({
  dashboard,
  entrance,
}: {
  dashboard: Awaited<ReturnType<typeof loadDashboard>>;
  entrance: string;
}) {
  if (!dashboard.ok) {
    return <ErrorNote>{dashboard.error}</ErrorNote>;
  }
  return <AttentionPanel lists={dashboard.data.lists} className={entrance} />;
}
