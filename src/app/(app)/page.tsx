import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { AdmissionsOverview } from "@/components/dashboard/admissions-overview";
import { AttentionCard } from "@/components/dashboard/attention-card";
import { MonthAdmissions } from "@/components/dashboard/month-admissions";
import { MonthSelect } from "@/components/dashboard/month-select";
import { MonthSwitcher } from "@/components/dashboard/month-switcher";
import { SummaryStrip } from "@/components/dashboard/summary-strip";
import { buttonVariants } from "@/components/ui/button";
import { requireActiveUser } from "@/lib/auth";
import { loadDashboard } from "@/lib/dashboard";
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
  const asked = typeof params.month === "string" ? params.month : null;
  const parsed = parseMonthKey(asked, currentKey);
  // There is nothing to show for a month that has not started.
  const monthKey = parsed > currentKey ? currentKey : parsed;
  const monthLabel = formatMonth(monthKey);

  const [dashboard, overview] = await Promise.all([
    loadDashboard(monthKey, user.role),
    loadOverview(monthKey),
  ]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Money is for {monthLabel}. Needs attention is as of today.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <MonthSwitcher monthKey={monthKey} currentKey={currentKey} />
          <MonthSelect monthKey={monthKey} currentKey={currentKey} />
          <Link href="/enrolments/new" className={buttonVariants({ size: "lg" })}>
            <Plus aria-hidden="true" />
            New enrolment
          </Link>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <section aria-labelledby="summary-heading" className="space-y-3">
            <h2 id="summary-heading" className="text-sm font-semibold">
              {monthLabel}
            </h2>
            {dashboard.ok ? (
              <SummaryStrip summary={dashboard.data.summary} />
            ) : (
              <ErrorNote>{dashboard.error}</ErrorNote>
            )}
          </section>

          {overview.ok ? (
            <>
              <AdmissionsOverview overview={overview.data} />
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
