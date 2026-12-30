import type { Metadata } from "next";
import { PhoneList, PhoneRow } from "@/components/phone-rows";
import Link from "next/link";
import { redirect } from "next/navigation";
import { cache, Suspense } from "react";
import { ChevronLeft, ChevronRight, FileDown, FileSpreadsheet } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { DownloadButton } from "@/components/reports/download-button";
import { PrintButton } from "@/components/reports/print-button";
import { YearSelect } from "@/components/reports/year-select";
import { Block, TableCardSkeleton } from "@/components/skeletons";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireActiveUser } from "@/lib/auth";
import { formatDate, formatRupees } from "@/lib/format";
import { formatMonth } from "@/lib/months";
import { loadCollections, loadYearReport } from "@/lib/reports";

export const metadata: Metadata = { title: "Reports" };

const HEAD = "text-xs font-medium tracking-wide text-muted-foreground uppercase";
const NUM = "text-right font-mono tabular-nums";

const loadReport = cache(loadYearReport);
const loadCollected = cache(loadCollections);

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string | string[] }>;
}) {
  const [user, params] = await Promise.all([requireActiveUser(), searchParams]);
  if (user.role !== "owner") redirect("/dashboard");

  const FIRST_YEAR = 2020;
  const thisYear = Number(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" }).slice(0, 4));
  const asked = Number(typeof params.year === "string" ? params.year : thisYear);
  const year = Number.isInteger(asked) && asked >= FIRST_YEAR && asked <= thisYear ? asked : thisYear;

  return (
    <div className="space-y-6 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-300 motion-safe:ease-out-quint">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 print:block">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Report for {year}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Every month, and the commission from each confirmed admission.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <YearSelect year={year} firstYear={FIRST_YEAR} currentYear={thisYear} />
          {year > FIRST_YEAR ? (
            <Button
              variant="outline"
              size="icon-sm"
              aria-label={`Show ${year - 1}`}
              render={<Link href={`/reports?year=${year - 1}`} />} nativeButton={false}
            >
              <ChevronLeft aria-hidden="true" />
            </Button>
          ) : null}
          {year < thisYear ? (
            <Button
              variant="outline"
              size="icon-sm"
              aria-label={`Show ${year + 1}`}
              render={<Link href={`/reports?year=${year + 1}`} />} nativeButton={false}
            >
              <ChevronRight aria-hidden="true" />
            </Button>
          ) : null}
          <span className="mx-1 hidden h-5 w-px bg-border sm:block" aria-hidden="true" />
          <DownloadButton href={`/reports/pdf?year=${year}`} filename={`aiou-report-${year}.pdf`}>
            <FileDown aria-hidden="true" />
            PDF
          </DownloadButton>
          <DownloadButton href={`/reports/export?year=${year}`} filename={`aiou-desk-${year}.csv`}>
            <FileSpreadsheet aria-hidden="true" />
            Excel
          </DownloadButton>
          <PrintButton />
        </div>
      </header>

      {/* One boundary for all three blocks: they arrive within a few milliseconds of each other, and
          separate ones made the lower blocks hop when the first one landed. */}
      <Suspense
        fallback={
          <div className="space-y-6">
            <div className="space-y-3">
              <Block className="h-5 w-32" />
              <TableCardSkeleton rows={10} label="Loading the month by month figures" />
            </div>
            <div className="space-y-3">
              <Block className="h-5 w-44" />
              <TableCardSkeleton rows={4} label="Loading commission by admission" />
            </div>
          </div>
        }
      >
        <MonthsSection year={year} />
        <CollectionsSection year={year} />
        <CommissionSection year={year} />
      </Suspense>
    </div>
  );
}

async function MonthsSection({ year }: { year: number }) {
  const result = await loadReport(year);
  if (!result.ok) {
    return (
      <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
        {result.error}
      </p>
    );
  }
  return (
      <section aria-labelledby="months-heading" className="space-y-3">
        <h2 id="months-heading" className="text-sm font-semibold">Month by month</h2>
        <div className="rounded-lg border border-border bg-card">
          <PhoneList label="Month by month" until="lg">
            {result.data.months.map((m) => (
              <PhoneRow
                key={m.month}
                title={formatMonth(m.month.slice(0, 7))}
                end={<span className="font-medium">Net {formatRupees(m.net)}</span>}
                meta={`Commission ${formatRupees(m.commission)} · Collected ${formatRupees(m.collected)} · Other income ${formatRupees(m.otherIncome)} · Expenses ${formatRupees(m.expenses)}`}
              />
            ))}
            <PhoneRow
              title={<span className="font-semibold">Year</span>}
              end={<span className="font-semibold">Net {formatRupees(result.data.totals.net)}</span>}
              meta={`Commission ${formatRupees(result.data.totals.commission)} · Collected ${formatRupees(result.data.totals.collected)} · Other income ${formatRupees(result.data.totals.otherIncome)} · Expenses ${formatRupees(result.data.totals.expenses)}`}
            />
          </PhoneList>
          <div className="hidden lg:block">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={`${HEAD} pl-4`}>Month</TableHead>
                <TableHead className={`${HEAD} text-right`}>Commission</TableHead>
                <TableHead className={`${HEAD} text-right`}>Collected</TableHead>
                <TableHead className={`${HEAD} text-right`}>Other income</TableHead>
                <TableHead className={`${HEAD} text-right`}>Expenses</TableHead>
                <TableHead className={`${HEAD} pr-4 text-right`}>Net</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.data.months.map((m) => (
                <TableRow key={m.month} className="h-9 hover:bg-muted/30 transition-colors">
                  <TableCell className="pl-4">{formatMonth(m.month.slice(0, 7))}</TableCell>
                  <TableCell className={NUM}>{formatRupees(m.commission)}</TableCell>
                  <TableCell className={NUM}>{formatRupees(m.collected)}</TableCell>
                  <TableCell className={NUM}>{formatRupees(m.otherIncome)}</TableCell>
                  <TableCell className={NUM}>{formatRupees(m.expenses)}</TableCell>
                  <TableCell className={`${NUM} pr-4 font-medium`}>{formatRupees(m.net)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow className="h-10 hover:bg-transparent">
                <TableCell className="pl-4 font-semibold">Year</TableCell>
                <TableCell className={`${NUM} font-semibold`}>{formatRupees(result.data.totals.commission)}</TableCell>
                <TableCell className={`${NUM} font-semibold`}>{formatRupees(result.data.totals.collected)}</TableCell>
                <TableCell className={`${NUM} font-semibold`}>{formatRupees(result.data.totals.otherIncome)}</TableCell>
                <TableCell className={`${NUM} font-semibold`}>{formatRupees(result.data.totals.expenses)}</TableCell>
                <TableCell className={`${NUM} pr-4 font-semibold`}>{formatRupees(result.data.totals.net)}</TableCell>
              </TableRow>
            </TableFooter>
          </Table>
          </div>
        </div>
      </section>
  );
}

async function CollectionsSection({ year }: { year: number }) {
  const [result, collections] = await Promise.all([loadReport(year), loadCollected(year)]);
  if (!result.ok) return null;
  return (
    <>
      {collections.length > 0 ? (
        <section aria-labelledby="collections-heading" className="space-y-3">
          <h2 id="collections-heading" className="text-sm font-semibold">
            Money collected
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {(
              [
                ["assistant", "By team member"],
                ["programme", "By programme"],
              ] as const
            ).map(([kind, title]) => (
              <div key={kind} className="rounded-lg border border-border bg-card">
                <h3 className="border-b border-border px-4 py-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  {title}
                </h3>
                <ul className="divide-y divide-border">
                  {collections
                    .filter((c) => c.kind === kind)
                    .map((c) => (
                      <li key={c.label} className="flex items-baseline justify-between gap-3 px-4 py-2 text-sm">
                        <span className="min-w-0 break-words">
                          {c.label}
                          <span className="text-xs text-muted-foreground">
                            {" "}
                            · {c.payments} {c.payments === 1 ? "payment" : "payments"}
                          </span>
                        </span>
                        <span className="font-mono font-medium tabular-nums">{formatRupees(c.collected)}</span>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}

async function CommissionSection({ year }: { year: number }) {
  const result = await loadReport(year);
  if (!result.ok) return null;
  return (
      <section aria-labelledby="commission-heading" className="space-y-3">
        <h2 id="commission-heading" className="text-sm font-semibold">Commission by admission</h2>
        {result.data.commissionLines.length === 0 ? (
          <EmptyState
            icon={FileSpreadsheet}
            title={`No confirmed admissions in ${year}`}
            className="py-8"
          >
            Commission lines appear here once an admission is confirmed.
          </EmptyState>
        ) : (
          <div className="rounded-lg border border-border bg-card">
            <PhoneList label="Commission by admission" until="2xl">
              {result.data.commissionLines.map((c) => (
                <PhoneRow
                  key={c.admissionId}
                  title={
                    <Link href={`/admissions/${c.admissionId}`} className="underline-offset-2 hover:underline">
                      {c.studentName}
                    </Link>
                  }
                  end={
                    <span className="font-medium">
                      {c.commission === null ? "AIOU fee missing" : formatRupees(c.commission)}
                    </span>
                  }
                  meta={`${formatDate(c.countedOn)} · ${c.programme} · Student fees ${formatRupees(c.studentFees)} · AIOU fees ${formatRupees(c.aiouFees)}`}
                />
              ))}
            </PhoneList>
            <div className="hidden 2xl:block">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className={`${HEAD} pl-4`}>Counted on</TableHead>
                  <TableHead className={HEAD}>Student</TableHead>
                  <TableHead className={HEAD}>Programme</TableHead>
                  <TableHead className={`${HEAD} text-right`}>Student fees</TableHead>
                  <TableHead className={`${HEAD} text-right`}>AIOU fees</TableHead>
                  <TableHead className={`${HEAD} pr-4 text-right`}>Commission</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.data.commissionLines.map((c) => (
                  <TableRow key={c.admissionId} className="h-9 hover:bg-muted/30 transition-colors">
                    <TableCell className="pl-4">{formatDate(c.countedOn)}</TableCell>
                    <TableCell>
                      <Link
                        href={`/admissions/${c.admissionId}`}
                        className="font-medium text-foreground underline-offset-2 hover:text-brand-700 hover:underline"
                      >
                        {c.studentName}
                      </Link>
                    </TableCell>
                    <TableCell className="max-w-64 truncate" title={c.programme}>
                      {c.programme}
                    </TableCell>
                    <TableCell className={NUM}>{formatRupees(c.studentFees)}</TableCell>
                    <TableCell className={NUM}>{formatRupees(c.aiouFees)}</TableCell>
                    <TableCell className={`${NUM} pr-4 font-medium`}>
                      {c.commission === null ? "AIOU fee missing" : formatRupees(c.commission)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          </div>
        )}
      </section>
  );
}
