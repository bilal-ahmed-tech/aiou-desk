import { PendingFade } from "@/components/nav-progress";
import type { Metadata } from "next";
import Link from "next/link";
import { cache, Suspense } from "react";
import { Paperclip, ReceiptText } from "lucide-react";
import { PhoneList, PhoneRow } from "@/components/phone-rows";
import { Pagination } from "@/components/search/pagination";
import { EmptyState } from "@/components/empty-state";
import { LiveSearch } from "@/components/search/live-search";
import { PaymentFilterNav } from "@/components/payments/payment-filter-nav";
import { InlineBlock } from "@/components/skeletons";
import { PaymentsTableSkeleton } from "@/components/list-skeletons";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireActiveUser } from "@/lib/auth";
import { formatDate, formatRupees } from "@/lib/format";
import {
  PAYMENTS_PER_PAGE,
  paymentFilter,
  searchPayments,
  type PaymentFilter,
} from "@/lib/payments";
import { paymentMethodLabel } from "@/data/payment-methods";
import { cleanSearch } from "@/lib/students";

export const metadata: Metadata = { title: "Payments" };

const HEAD = "text-xs font-medium tracking-wide text-muted-foreground uppercase";
const NUM = "text-right font-mono tabular-nums";

const FILTER_WORDS: Record<PaymentFilter, string> = {
  posted: "posted",
  voided: "voided",
  all: "",
};

function pageLink(q: string, page: number, filter: PaymentFilter): string {
  const params = new URLSearchParams();
  if (filter !== "posted") params.set("status", filter);
  if (q !== "") params.set("q", q);
  if (page > 1) params.set("page", String(page));
  const text = params.toString();
  return text === "" ? "/payments" : `/payments?${text}`;
}

/** The same search is asked for by the count and by the list; this makes it one database call per request. */
const loadPayments = cache(searchPayments);

type Query = { q: string; filter: PaymentFilter; page: number };

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; page?: string | string[]; status?: string | string[] }>;
}) {
  await requireActiveUser();
  const params = await searchParams;
  const q = cleanSearch(typeof params.q === "string" ? params.q : "");
  const filter = paymentFilter(typeof params.status === "string" ? params.status : undefined);
  const asked = Number(typeof params.page === "string" ? params.page : "1");
  const page = Number.isInteger(asked) && asked >= 1 && asked <= 10_000 ? asked : 1;
  const query: Query = { q, filter, page };

  // The title, the filter and the search box are ready at once; the count and the table fill in when the data is.
  return (
    <div className="space-y-6 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-300 motion-safe:ease-out-quint">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1 basis-60">
          <h1 className="text-xl font-semibold tracking-tight">Payments</h1>
          <p className="mt-1 min-h-5 truncate text-sm text-muted-foreground" aria-live="polite">
            <Suspense fallback={<InlineBlock className="h-4 w-48" />}>
              <PaymentsCount {...query} />
            </Suspense>
          </p>
        </div>
        <PaymentFilterNav current={filter} q={q} />
      </header>

      <LiveSearch label="Search payments" placeholder="Student, receipt no or note" initial={q} />

      <PendingFade>
        <Suspense fallback={<PaymentsTableSkeleton />}>
          <PaymentsList {...query} />
        </Suspense>
      </PendingFade>
    </div>
  );
}

async function PaymentsCount({ q, filter, page }: Query) {
  const result = await loadPayments(q, page, filter);
  if (!result.ok) return null;
  return `${result.total} ${result.total === 1 ? "payment" : "payments"}${FILTER_WORDS[filter] === "" ? "" : ` ${FILTER_WORDS[filter]}`}${q === "" ? "" : ` matching "${q}"`}.`;
}

async function PaymentsList({ q, filter, page }: Query) {
  const result = await loadPayments(q, page, filter);
  const pages = result.ok ? Math.max(1, Math.ceil(result.total / PAYMENTS_PER_PAGE)) : 1;

  return (
    <>
      {!result.ok ? (
        <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
          {result.error}
        </p>
      ) : result.rows.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title={q === "" && filter === "posted" ? "No payments yet" : "No matching payments"}
        >
          {q === "" && filter === "posted"
            ? "Payments appear here once they are recorded on an admission."
            : "Try a different name, receipt number or note."}
        </EmptyState>
      ) : (
        <>
          <div className="rounded-lg border border-border bg-card">
            <PhoneList label="Payments" until="lg">
              {result.rows.map((p) => (
                <PhoneRow
                  key={p.paymentId}
                  title={
                    <Link
                      href={`/admissions/${p.admissionId}`}
                      className="underline-offset-2 hover:underline focus-visible:underline"
                    >
                      {p.studentName.trim() === "" ? "Unknown student" : p.studentName}
                    </Link>
                  }
                  end={
                    <span className={p.status === "voided" ? "text-muted-foreground line-through" : "font-medium"}>
                      {formatRupees(p.amount)}
                    </span>
                  }
                  meta={
                    <>
                      <span className="font-mono">{p.receiptNo}</span> · {formatDate(p.paidOn)} · {paymentMethodLabel(p.method)}
                      {p.paidDirectToAiou ? " · paid to AIOU" : ""}
                      {p.status === "voided" ? " · Cancelled" : ""}
                      {p.hasProof ? " · Proof attached" : ""}
                    </>
                  }
                />
              ))}
            </PhoneList>
            <div className="hidden lg:block">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className={`${HEAD} pl-4`}>Receipt</TableHead>
                  <TableHead className={HEAD}>Date</TableHead>
                  <TableHead className={HEAD}>Student</TableHead>
                  <TableHead className={`${HEAD} hidden xl:table-cell`}>Programme</TableHead>
                  <TableHead className={HEAD}>Method</TableHead>
                  <TableHead className={`${HEAD} text-right`}>Amount</TableHead>
                  <TableHead className={`${HEAD} text-right`}>Balance after</TableHead>
                  <TableHead className={`${HEAD} pr-4`}>Proof</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.rows.map((p) => (
                  <TableRow key={p.paymentId} className={`h-9 hover:bg-muted/30 transition-colors ${p.status === "voided" ? "text-muted-foreground" : ""}`}>
                    <TableCell className="pl-4 font-mono tabular-nums">
                      {p.status === "voided" ? <span className="line-through">{p.receiptNo}</span> : p.receiptNo}
                      {p.status === "voided" ? <Badge variant="secondary" className="ml-2">Cancelled</Badge> : null}
                    </TableCell>
                    <TableCell>{formatDate(p.paidOn)}</TableCell>
                    <TableCell>
                      <Link
                        href={`/admissions/${p.admissionId}`}
                        className="font-medium text-foreground underline-offset-2 hover:text-primary-text hover:underline focus-visible:underline"
                      >
                        {p.studentName.trim() === "" ? "Unknown student" : p.studentName}
                      </Link>
                    </TableCell>
                    <TableCell className="hidden max-w-56 truncate xl:table-cell" title={p.programmeName}>
                      {p.programmeName}
                    </TableCell>
                    <TableCell>
                      {paymentMethodLabel(p.method)}
                      {p.paidDirectToAiou ? <span className="ml-2 text-xs text-muted-foreground">paid to AIOU</span> : null}
                    </TableCell>
                    <TableCell className={`${NUM} ${p.status === "voided" ? "line-through" : "font-medium"}`}>
                      {formatRupees(p.amount)}
                    </TableCell>
                    <TableCell className={NUM}>{p.balanceAfter === null ? "—" : formatRupees(p.balanceAfter)}</TableCell>
                    <TableCell className="pr-4 text-xs whitespace-nowrap">
                      {p.hasProof ? (
                        <span className="inline-flex items-center gap-1 text-muted-foreground">
                          <Paperclip aria-hidden="true" className="size-3" />
                          Attached
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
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
            singular="payment"
            plural="payments"
            hrefFor={(target) => pageLink(q, target, filter)}
          />
        </>
      )}
    </>
  );
}
