import Link from "next/link";
import { Wallet } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PhoneList, PhoneRow } from "@/components/phone-rows";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { paymentMethodLabel } from "@/data/payment-methods";
import { formatDate, formatRupees } from "@/lib/format";
import type { PaymentRow } from "@/lib/payments";

const HEAD = "text-xs font-medium tracking-wide text-muted-foreground uppercase";

/** One student's payments across all their admissions: what was paid, when, how, and what is left. */
export function StudentPayments({
  payments,
  programmeByAdmission,
  balanceTotal,
}: {
  payments: PaymentRow[];
  programmeByAdmission: Map<string, string>;
  balanceTotal: number;
}) {
  if (payments.length === 0) {
    return (
      <EmptyState icon={Wallet} title="No payments yet">
        Payments are recorded on the admission page. They will be listed here.
      </EmptyState>
    );
  }
  const paid = payments.reduce((sum, p) => (p.status === "posted" ? sum + p.amount : sum), 0);
  const programme = (p: PaymentRow) => programmeByAdmission.get(p.admissionId) ?? "Admission";

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-border bg-card px-4 py-3">
          <dt className="text-xs text-muted-foreground">Paid so far</dt>
          <dd className="mt-1 font-mono text-lg font-medium tabular-nums">{formatRupees(paid)}</dd>
        </div>
        <div className="rounded-xl border border-border bg-card px-4 py-3">
          <dt className="text-xs text-muted-foreground">Still to pay</dt>
          <dd className="mt-1 font-mono text-lg font-medium tabular-nums">
            {formatRupees(balanceTotal)}
          </dd>
        </div>
      </dl>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <PhoneList label="Payments" until="lg">
          {payments.map((p) => (
            <PhoneRow
              key={p.paymentId}
              title={
                <Link
                  href={`/admissions/${p.admissionId}`}
                  className="underline-offset-2 hover:underline focus-visible:underline"
                >
                  {programme(p)}
                </Link>
              }
              end={
                <span
                  className={
                    p.status === "voided" ? "text-muted-foreground line-through" : "font-medium"
                  }
                >
                  {formatRupees(p.amount)}
                </span>
              }
              meta={
                <>
                  <span className="font-mono">{p.receiptNo}</span> · {formatDate(p.paidOn)} ·{" "}
                  {paymentMethodLabel(p.method)}
                  {p.paidDirectToAiou ? " · paid to AIOU" : ""}
                  {p.status === "voided" ? " · Cancelled" : ""}
                  {p.balanceAfter === null ? "" : ` · Left ${formatRupees(p.balanceAfter)}`}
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
                <TableHead className={HEAD}>Programme</TableHead>
                <TableHead className={HEAD}>Method</TableHead>
                <TableHead className={`${HEAD} text-right`}>Amount</TableHead>
                <TableHead className={`${HEAD} pr-4 text-right`}>Left to pay</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((p) => (
                <TableRow
                  key={p.paymentId}
                  className={`h-11 hover:bg-muted/30 ${p.status === "voided" ? "text-muted-foreground" : ""}`}
                >
                  <TableCell className="pl-4 font-mono tabular-nums">
                    <span className={p.status === "voided" ? "line-through" : ""}>
                      {p.receiptNo}
                    </span>
                    {p.status === "voided" ? (
                      <Badge variant="secondary" className="ml-2">
                        Cancelled
                      </Badge>
                    ) : null}
                  </TableCell>
                  <TableCell>{formatDate(p.paidOn)}</TableCell>
                  <TableCell>
                    <Link
                      href={`/admissions/${p.admissionId}`}
                      className="underline-offset-2 hover:underline focus-visible:underline"
                    >
                      {programme(p)}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {paymentMethodLabel(p.method)}
                    {p.paidDirectToAiou ? (
                      <span className="ml-2 text-xs text-muted-foreground">paid to AIOU</span>
                    ) : null}
                  </TableCell>
                  <TableCell
                    className={`text-right font-mono tabular-nums ${p.status === "voided" ? "line-through" : "font-medium"}`}
                  >
                    {formatRupees(p.amount)}
                  </TableCell>
                  <TableCell className="pr-4 text-right font-mono text-muted-foreground tabular-nums">
                    {p.balanceAfter === null ? "—" : formatRupees(p.balanceAfter)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
