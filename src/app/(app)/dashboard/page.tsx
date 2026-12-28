import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Printer } from "lucide-react";
import { cache, Suspense } from "react";
import { AttentionPanel } from "@/components/dashboard/attention-panel";
import { DeadlineBanner } from "@/components/dashboard/deadline-banner";
import { StatusStrip } from "@/components/dashboard/status-strip";
import { EmptyDashboard } from "@/components/dashboard/empty-state";
import { MoneyChart } from "@/components/dashboard/money-chart";
import { MonthSelect } from "@/components/dashboard/month-select";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import { SummaryStrip } from "@/components/dashboard/summary-strip";
import { Block } from "@/components/skeletons";
import { buttonVariants } from "@/components/ui/button";
import { requireActiveUser, type ActiveUser } from "@/lib/auth";
import { loadActivity } from "@/lib/dashboard-activity";
import { loadDashboard } from "@/lib/dashboard";
import { sumMonths } from "@/lib/dashboard-mappers";
import { formatDate } from "@/lib/format";
import { currentMonthKey, formatMonth, parseMonthKey } from "@/lib/months";
import { loadOverview } from "@/lib/overview";
import { trendForYear } from "@/lib/trend";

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

type DashboardProps = { searchParams: Promise<{ month?: string | string[] }> };

/** Several blocks ask for the same figures; this makes each one a single database call per request. */
const getDashboard = cache(loadDashboard);
const getOverview = cache(loadOverview);

type Role = ActiveUser["role"];

/**
 * The title, the buttons and the month picker are ready at once. Every block below fills in on its own
 * as soon as its data is there, behind a placeholder of the same size, so nothing jumps and nothing waits
 * for a slower neighbour.
 */
export default async function DashboardPage({ searchParams }: DashboardProps) {
  const [user, params] = await Promise.all([requireActiveUser(), searchParams]);

  const currentKey = currentMonthKey(new Date());
  // With no month in the address the money block shows every month together.
  const asked = typeof params.month === "string" ? parseMonthKey(params.month, "") : "";
  const monthKey = asked === "" ? null : asked > currentKey ? currentKey : asked;
  const monthLabel = monthKey === null ? null : formatMonth(monthKey);
  const owner = user.role === "owner";

  return (
    <div className="space-y-5">
      <header className={`flex flex-wrap items-end justify-between gap-x-6 gap-y-2 ${ENTRANCE}`}>
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Dashboard</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">{formatDate(new Date().toISOString().slice(0, 10))}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {owner ? (
            <Link href="/admission-form" className={buttonVariants({ variant: "outline", size: "lg" })}>
              <Printer aria-hidden="true" />
              Print admission form
            </Link>
          ) : null}
          {/* On a phone the centre tab already starts an enrolment. */}
          <Link href="/enrolments/new" className={`${buttonVariants({ size: "lg" })} max-md:hidden`}>
            <Plus aria-hidden="true" />
            New enrolment
          </Link>
        </div>
      </header>

      <Suspense fallback={null}>
        <DeadlineBanner />
      </Suspense>

      {owner ? (
        <Suspense fallback={<div className="h-[118px] rounded-lg border border-border bg-card max-md:h-[220px]" aria-hidden="true" />}>
          <StatusStrip />
        </Suspense>
      ) : null}

      <Suspense fallback={null}>
        <NewAccountNote />
      </Suspense>

      {/* Money is one row of four figures across the top; the work and the history sit side by side under it. */}
      <section aria-labelledby="money-heading" className={`space-y-3 ${ENTRANCE} delay-75`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="money-heading" className="text-sm font-semibold text-foreground">
            Money{" "}
            <span className="font-normal text-muted-foreground">
              · {monthLabel ?? "all months"}
            </span>
          </h2>
          <div className="flex items-center gap-3">
            {owner ? (
              <Link
                href="/reports"
                className="inline-flex min-h-6 items-center text-xs font-medium text-primary-text underline-offset-2 hover:underline"
              >
                Month by month
              </Link>
            ) : null}
            <MonthSelect monthKey={monthKey} currentKey={currentKey} />
          </div>
        </div>
        <Suspense
          fallback={
            <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 lg:grid-cols-4" role="status" aria-label="Loading the figures">
              <Block className="h-32 rounded-xl min-[380px]:col-span-2 lg:col-span-1" />
              <Block className="h-32 rounded-xl" />
              <Block className="h-32 rounded-xl" />
              <Block className="h-32 rounded-xl" />
            </div>
          }
        >
          <MoneySummary role={user.role} monthKey={monthKey} />
        </Suspense>
      </section>

      {owner ? (
        <Suspense fallback={<div className="h-[326px] rounded-xl border border-border bg-card" aria-hidden="true" />}>
          <MoneyByMonth currentKey={currentKey} />
        </Suspense>
      ) : null}

      <div className="grid items-stretch gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className={`min-w-0 ${ENTRANCE} delay-100`}>
          <Suspense fallback={<Block className="h-[32rem] w-full rounded-xl" />}>
            <WorkList role={user.role} />
          </Suspense>
        </div>

        <div className={`min-w-0 ${ENTRANCE} delay-150`}>
          <Suspense fallback={<Block className="h-80 w-full rounded-xl" />}>
            <Activity />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

/** Shown only on an account with no students yet. */
async function NewAccountNote() {
  const overview = await getOverview(null);
  return overview.ok && overview.data.students === 0 ? <EmptyDashboard /> : null;
}

async function MoneySummary({ role, monthKey }: { role: Role; monthKey: string | null }) {
  const dashboard = await getDashboard(role);
  if (!dashboard.ok) return <ErrorNote>{dashboard.error}</ErrorNote>;

  const months = dashboard.data.months;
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
  // Months are newest first, so the month before the chosen one is next in the list.
  const monthIndex =
    monthKey === null ? -1 : months.findIndex((month) => month.monthStart.slice(0, 7) === monthKey);
  const previous = monthIndex >= 0 ? (months[monthIndex + 1] ?? null) : null;

  return <SummaryStrip summary={shown} period={monthKey === null ? "overall" : "month"} previous={previous} />;
}

async function MoneyByMonth({ currentKey }: { currentKey: string }) {
  const [dashboard, overview] = await Promise.all([getDashboard("owner"), getOverview(null)]);
  const isNewAccount = overview.ok && overview.data.students === 0;
  if (!dashboard.ok || isNewAccount) return null;
  const chartYear = Number(currentKey.slice(0, 4));
  return (
    <section
      aria-labelledby="chart-heading"
      className={`min-w-0 space-y-3 rounded-xl border border-border bg-card p-4 shadow-card ${ENTRANCE} delay-100`}
    >
      <h2 id="chart-heading" className="text-base font-semibold tracking-tight">
        Money by month <span className="text-sm font-normal text-muted-foreground">· {chartYear}</span>
      </h2>
      <MoneyChart months={trendForYear(chartYear, dashboard.data.months)} year={chartYear} />
    </section>
  );
}

async function WorkList({ role }: { role: Role }) {
  const dashboard = await getDashboard(role);
  return dashboard.ok ? <AttentionPanel lists={dashboard.data.lists} /> : <ErrorNote>{dashboard.error}</ErrorNote>;
}

async function Activity() {
  return <RecentActivity result={await loadActivity()} />;
}
