import { PendingFade } from "@/components/nav-progress";
import { BulkCheck } from "@/components/admission/bulk-check";
import type { Metadata } from "next";
import { PhoneList, PhoneRow } from "@/components/phone-rows";
import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { cache, Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { FilterChips } from "@/components/search/filter-chips";
import { LiveSearch } from "@/components/search/live-search";
import { Pagination } from "@/components/search/pagination";
import { InlineBlock } from "@/components/skeletons";
import { AdmissionsTableSkeleton } from "@/components/list-skeletons";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireActiveUser } from "@/lib/auth";
import {
  ADMISSIONS_PER_PAGE,
  ADMISSION_STATUS_FILTERS,
  MONEY_FILTERS,
  moneyFilter,
  checkFilter,
  CHECK_FILTERS,
  LIST_FILTERS,
  listFilter,
  searchAdmissions,
  statusFilter,
} from "@/lib/admissions-list";
import { formatRupees } from "@/lib/format";
import { formatSession } from "@/lib/sessions";
import { cleanSearch } from "@/lib/students";

export const metadata: Metadata = { title: "Admissions" };

const HEAD = "text-xs font-medium tracking-wide text-muted-foreground uppercase";

type Params = { q?: string | string[]; status?: string | string[]; money?: string | string[]; flag?: string | string[]; list?: string | string[]; page?: string | string[] };

function first(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

/** The count and the list ask the same question; this makes it one database call per request. */
const loadAdmissions = cache(searchAdmissions);

type Ask = {
  q: string;
  status: ReturnType<typeof statusFilter>;
  money: ReturnType<typeof moneyFilter>;
  check: ReturnType<typeof checkFilter>;
  list: ReturnType<typeof listFilter>;
  page: number;
};

export default async function AdmissionsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const [user, params] = await Promise.all([requireActiveUser(), searchParams]);
  const q = cleanSearch(first(params.q));
  const status = statusFilter(first(params.status));
  const money = moneyFilter(first(params.money));
  const check = checkFilter(first(params.flag));
  const list = listFilter(first(params.list));
  const asked = Number(first(params.page) || "1");
  const page = Number.isInteger(asked) && asked >= 1 && asked <= 10_000 ? asked : 1;

  const keep = {
    q,
    status: status === "open" ? "" : status,
    money: money === "any" ? "" : money,
    flag: check === "any" ? "" : check,
    list: list === "any" ? "" : list,
  };
  // The AIOU fee list is for people who may see commission; anyone else never sees the choice,
  // unless they arrived on it from the dashboard.
  const listOptions = LIST_FILTERS.filter(
    (f) => f.value !== "aiou_fees" || user.role === "owner" || list === "aiou_fees",
  );
  const pageLink = (target: number) => {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries(keep)) if (value !== "") next.set(key, value);
    if (target > 1) next.set("page", String(target));
    const text = next.toString();
    return text === "" ? "/admissions" : `/admissions?${text}`;
  };
  const filtered = q !== "" || status !== "open" || money !== "any" || check !== "any" || list !== "any";

  const ask: Ask = { q, status, money, check, list, page };

  // The title, the button, the search and the filters are ready at once; the count and the table fill in when the data is.
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1 basis-60">
          <h1 className="text-xl font-semibold tracking-tight">Admissions</h1>
          <p className="mt-1 min-h-5 truncate text-sm text-muted-foreground" aria-live="polite">
            <Suspense fallback={<InlineBlock className="h-4 w-44" />}>
              <AdmissionsCount ask={ask} filtered={filtered} />
            </Suspense>
          </p>
        </div>
        <Button render={<Link href="/enrolments/new" />} nativeButton={false}>
          New enrolment
        </Button>
      </header>

      <div className="space-y-3">
        <LiveSearch label="Search admissions" placeholder="Name, CNIC, phone or programme" initial={q} />
        <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
          <FilterChips
            label="Status"
            showLabel
            param="status"
            options={ADMISSION_STATUS_FILTERS}
            current={status}
            basePath="/admissions"
            keep={keep}
          />
          <FilterChips
            label="Money"
            showLabel
            param="money"
            options={MONEY_FILTERS}
            current={money}
            basePath="/admissions"
            keep={keep}
          />
          <FilterChips
            label="Checks"
            showLabel
            param="flag"
            options={CHECK_FILTERS}
            current={check}
            basePath="/admissions"
            keep={keep}
          />
          <FilterChips
            label="Dashboard list"
            showLabel
            param="list"
            options={listOptions}
            current={list}
            basePath="/admissions"
            keep={keep}
          />
        </div>
      </div>

      <PendingFade>
        <Suspense fallback={<AdmissionsTableSkeleton />}>
          <AdmissionsList ask={ask} owner={user.role === "owner"} filtered={filtered} pageLink={pageLink} />
        </Suspense>
      </PendingFade>
    </div>
  );
}

async function AdmissionsCount({ ask, filtered }: { ask: Ask; filtered: boolean }) {
  const result = await loadAdmissions(ask.q, ask.status, ask.money, ask.check, ask.list, ask.page);
  if (!result.ok) return null;
  return `${result.total} ${result.total === 1 ? "admission" : "admissions"}${filtered ? " match" : ""}.`;
}

async function AdmissionsList({
  ask,
  owner,
  filtered,
  pageLink,
}: {
  ask: Ask;
  owner: boolean;
  filtered: boolean;
  pageLink: (target: number) => string;
}) {
  const { q, status, money, check, list, page } = ask;
  const result = await loadAdmissions(q, status, money, check, list, page);
  const pages = result.ok ? Math.max(1, Math.ceil(result.total / ADMISSIONS_PER_PAGE)) : 1;

  return (
    <>
      {!result.ok ? (
        <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
          {result.error}
        </p>
      ) : result.rows.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={filtered ? "No admissions match" : "No admissions yet"}
          action={
            filtered ? (
              <Button variant="outline" render={<Link href="/admissions" />} nativeButton={false}>
                Clear filters
              </Button>
            ) : (
              <Button render={<Link href="/enrolments/new" />} nativeButton={false}>
                New enrolment
              </Button>
            )
          }
        >
          {filtered ? "Try a different name or loosen a filter." : "Enrol a student to start keeping records."}
        </EmptyState>
      ) : (
        <>
          {owner && check === "check" ? (
            <BulkCheck admissionIds={result.rows.map((row) => row.admissionId)} />
          ) : null}
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <PhoneList label="Admissions" until="xl">
              {result.rows.map((row) => (
                <PhoneRow
                  key={row.admissionId}
                  title={
                    <Link
                      href={`/admissions/${row.admissionId}`}
                      className="-my-2 block truncate py-2 underline-offset-2 hover:underline focus-visible:underline"
                    >
                      {row.studentName}
                    </Link>
                  }
                  end={
                    <span
                      className={
                        row.balanceDue > 0 ? "font-medium text-danger-700 dark:text-danger-300" : "text-muted-foreground"
                      }
                    >
                      {row.balanceDue > 0
                        ? formatRupees(row.balanceDue)
                        : row.credit > 0
                          ? `Credit ${formatRupees(row.credit)}`
                          : "Paid in full"}
                    </span>
                  }
                  meta={`${row.programmeName} · ${formatSession(row.startSession)}`}
                >
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <StatusBadge status={row.status} />
                    {row.needsCheck ? (
                      <span className="text-xs text-warning-700 dark:text-warning-300">Needs a check</span>
                    ) : null}
                    <span className="text-xs text-muted-foreground">Paid {formatRupees(row.paidTotal)}</span>
                  </div>
                </PhoneRow>
              ))}
            </PhoneList>
            <div className="hidden xl:block">
            <Table className="min-w-[46rem]">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className={`${HEAD} pl-4`}>Student</TableHead>
                  <TableHead className={HEAD}>Programme</TableHead>
                  <TableHead className={HEAD}>Status</TableHead>
                  <TableHead className={HEAD}>Paid</TableHead>
                  <TableHead className={`${HEAD} pr-4`}>Left to pay</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.rows.map((row) => (
                  <TableRow key={row.admissionId} className="h-12 transition-colors hover:bg-muted/30">
                    <TableCell className="pl-4">
                      <Link
                        href={`/admissions/${row.admissionId}`}
                        className="-my-2 block truncate py-2 font-medium underline-offset-2 hover:underline focus-visible:underline"
                      >
                        {row.studentName}
                      </Link>
                      <p className="truncate text-xs text-muted-foreground">Son/daughter of {row.fatherName}</p>
                    </TableCell>
                    <TableCell className="max-w-56 text-sm">
                      <span className="block truncate">{row.programmeName}</span>
                      <span className="text-xs text-muted-foreground">{formatSession(row.startSession)}</span>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={row.status} />
                        {row.needsCheck ? <span className="text-xs text-warning-700 dark:text-warning-300">Needs a check</span> : null}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs tabular-nums">{formatRupees(row.paidTotal)}</TableCell>
                    <TableCell
                      className={`pr-4 font-mono text-xs tabular-nums ${
                        row.balanceDue > 0 ? "font-medium text-danger-700 dark:text-danger-300" : "text-muted-foreground"
                      }`}
                    >
                      {row.balanceDue > 0
                        ? formatRupees(row.balanceDue)
                        : row.credit > 0
                          ? `Credit ${formatRupees(row.credit)}`
                          : "Paid in full"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          </div>

          <Pagination
            page={page}
            pages={pages}
            total={result.total}
            singular="admission"
            plural="admissions"
            hrefFor={pageLink}
          />
        </>
      )}
    </>
  );
}
