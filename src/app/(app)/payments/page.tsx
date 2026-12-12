import type { Metadata } from "next";
import Link from "next/link";
import { Paperclip, ReceiptText } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PaymentFilterNav } from "@/components/payments/payment-filter-nav";
import { Badge } from "@/components/ui/badge";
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

  const result = await searchPayments(q, page, filter);
  const pages = result.ok ? Math.max(1, Math.ceil(result.total / PAYMENTS_PER_PAGE)) : 1;

  return (
    <div className="space-y-6 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-300">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Payments</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {result.ok
              ? `${result.total} ${result.total === 1 ? "payment" : "payments"}${FILTER_WORDS[filter] === "" ? "" : ` ${FILTER_WORDS[filter]}`}${q === "" ? "" : ` matching "${q}"`}.`
              : ""}
          </p>
        </div>
        <PaymentFilterNav current={filter} q={q} />
      </header>

      <form action="/payments" method="get" role="search" className="flex max-w-lg gap-2">
        {filter !== "posted" ? <input type="hidden" name="status" value={filter} /> : null}
        <label htmlFor="payment-search" className="sr-only">
          Search by student, receipt number or note
        </label>
        <input
          id="payment-search"
          name="q"
          type="search"
          defaultValue={q}
          maxLength={60}
          placeholder="Student, receipt no or note"
          className="h-9 min-w-0 flex-1 rounded-md border border-input bg-card px-3 text-sm transition-[color,background-color,border-color,box-shadow] duration-150 ease-out outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        <Button type="submit" variant="outline">
          Search
        </Button>
      </form>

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
                        className="font-medium text-foreground underline-offset-2 hover:text-brand-700 hover:underline focus-visible:underline"
                      >
                        {p.studentName}
                      </Link>
                    </TableCell>
                    <TableCell className="hidden xl:table-cell">{p.programmeName}</TableCell>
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
                        <span className="text-neutral-400">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {pages > 1 ? (
            <nav aria-label="Pages" className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                Page {page} of {pages}
              </span>
              <div className="flex gap-2">
                {page > 1 ? (
                  <Button variant="outline" size="sm" render={<Link href={pageLink(q, page - 1, filter)} />} nativeButton={false}>
                    Previous
                  </Button>
                ) : null}
                {page < pages ? (
                  <Button variant="outline" size="sm" render={<Link href={pageLink(q, page + 1, filter)} />} nativeButton={false}>
                    Next
                  </Button>
                ) : null}
              </div>
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}
