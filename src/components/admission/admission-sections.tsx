import Link from "next/link";
import { RecordRefund, VoidRefund } from "@/components/admission/refund-controls";
import { ResolveObjection } from "@/components/admission/workflow-dialogs";
import { EditFee } from "@/components/admission/fee-edit-controls";
import { PaymentProof } from "@/components/admission/payment-proof";
import { VoidPayment } from "@/components/admission/payment-actions";
import { StatusBadge } from "@/components/status-badge";
import { StatTile } from "@/components/dashboard/stat-tile";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CANCEL_REASONS, labelOf } from "@/data/labels";
import { paymentMethodLabel } from "@/data/payment-methods";
import type { AdmissionDetail } from "@/lib/admission-detail";
import { formatDate, formatRupees } from "@/lib/format";
import { formatSession } from "@/lib/sessions";

const HEAD = "text-xs font-medium tracking-wide text-neutral-600 uppercase";
const HEAD_RIGHT = `${HEAD} text-right`;
const MONEY = "text-right font-mono tabular-nums";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[9rem_minmax(0,1fr)] gap-3 py-2 text-sm">
      <dt className="text-neutral-600">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function AdmissionFacts({ detail }: { detail: AdmissionDetail }) {
  const h = detail.header;
  return (
    <section aria-labelledby="facts-heading" className="space-y-3">
      <h2 id="facts-heading" className="text-sm font-semibold">
        Admission
      </h2>
      <dl className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-card px-4">
        <Row label="Student">
          <Link href={`/students/${h.studentId}`} className="font-medium underline-offset-2 hover:underline">
            {h.studentName}
          </Link>
          <span className="text-neutral-600">, son or daughter of {h.fatherName}</span>
        </Row>
        <Row label="Phone">
          <span className="font-mono tabular-nums">{h.phone}</span>
        </Row>
        <Row label="Programme">{h.programmeName}</Row>
        <Row label="Starts">{formatSession(h.startSession)}</Row>
        <Row label="Semesters">{h.semesterCount}</Row>
        <Row label="Status">
          <StatusBadge status={h.status} />
          {h.status === "cancelled" && h.cancelReason ? (
            <span className="ml-2 text-neutral-600">
              {labelOf(CANCEL_REASONS, h.cancelReason)}
              {h.cancelNote ? `: ${h.cancelNote}` : ""}
            </span>
          ) : null}
        </Row>
        {h.confirmedOn ? <Row label="Confirmed on">{formatDate(h.confirmedOn)}</Row> : null}
        {h.aiouStudentId ? (
          <Row label="AIOU student ID">
            <span className="font-mono tabular-nums">{h.aiouStudentId}</span>
          </Row>
        ) : null}
        {h.needsCheck ? (
          <Row label="Check">{h.checkedAt ? `Checked ${formatDate(h.checkedAt)}` : "Waiting for a check"}</Row>
        ) : null}
        {h.notes ? <Row label="Notes">{h.notes}</Row> : null}
      </dl>
    </section>
  );
}

export function MoneyTiles({ detail }: { detail: AdmissionDetail }) {
  const m = detail.money;
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {m.totalDiscount > 0 ? (
        <StatTile label="Fees due" value={formatRupees(m.totalDue)} hint={`After a discount of ${formatRupees(m.totalDiscount)}.`} />
      ) : (
        <StatTile label="Fees due" value={formatRupees(m.totalDue)} />
      )}
      <StatTile label="Paid" value={formatRupees(m.paid)} />
      <StatTile label="Balance" value={formatRupees(m.balance)} tone={m.balance > 0 ? "negative" : "default"} />
      {m.commission === null ? (
        m.credit > 0 ? <StatTile label="Credit" value={formatRupees(m.credit)} hint="Paid beyond the fees so far." /> : null
      ) : (
        <StatTile label="Commission" value={formatRupees(m.commission)} tone={m.commission >= 0 ? "positive" : "negative"} />
      )}
    </div>
  );
}

export function FeesTable({
  detail,
  actions,
  canEdit = false,
}: {
  detail: AdmissionDetail;
  actions?: React.ReactNode;
  /** The owner can edit what the student pays for a fee. */
  canEdit?: boolean;
}) {
  const pending = detail.header.semesterCount - detail.fees.filter((f) => f.kind === "semester").length;
  return (
    <section aria-labelledby="fees-heading" className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="fees-heading" className="text-sm font-semibold">
          Fees
        </h2>
        {actions}
        {detail.allYearsEntered || detail.header.status === "cancelled" ? null : (
          <Link href={`/admissions/${detail.header.id}/next-year`} className="text-sm font-medium underline-offset-2 hover:underline">
            Add next year ({pending} {pending === 1 ? "semester" : "semesters"} not entered)
          </Link>
        )}
      </div>
      <div className="rounded-lg border border-neutral-200 bg-card">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className={`${HEAD} pl-4`}>Fee</TableHead>
              <TableHead className={HEAD_RIGHT}>Fee</TableHead>
              <TableHead className={HEAD_RIGHT}>Discount</TableHead>
              <TableHead className={HEAD_RIGHT}>Paid</TableHead>
              <TableHead className={`${HEAD_RIGHT} ${canEdit ? "" : "pr-4"}`}>Remaining</TableHead>
              {canEdit ? <TableHead className="w-14 pr-4"><span className="sr-only">Actions</span></TableHead> : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {detail.fees.map((fee) => (
              <TableRow key={fee.id} className="h-9">
                <TableCell className="pl-4">
                  {fee.description}
                  {fee.sessionCode ? (
                    <span className="ml-2 text-xs text-neutral-600">{formatSession(fee.sessionCode)}</span>
                  ) : null}
                  {fee.isDue ? null : <span className="ml-2 text-xs text-neutral-600">not due yet</span>}
                </TableCell>
                <TableCell className={MONEY}>{formatRupees(fee.studentFee)}</TableCell>
                <TableCell className={MONEY}>{fee.discount > 0 ? `−${formatRupees(fee.discount)}` : "–"}</TableCell>
                <TableCell className={MONEY}>{formatRupees(fee.paid)}</TableCell>
                <TableCell className={`${MONEY} ${canEdit ? "" : "pr-4"} font-medium`}>{formatRupees(fee.remaining)}</TableCell>
                {canEdit ? (
                  <TableCell className="pr-4 text-right">
                    <EditFee admissionId={detail.header.id} feeItemId={fee.id} label={fee.description} current={fee.studentFee} />
                  </TableCell>
                ) : null}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}

export function PaymentsTable({
  detail,
  canVoid,
  actions,
}: {
  detail: AdmissionDetail;
  canVoid: boolean;
  actions: React.ReactNode;
}) {
  return (
    <section aria-labelledby="payments-heading" className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id="payments-heading" className="text-sm font-semibold">
          Payments
        </h2>
        {detail.header.status === "cancelled" ? null : actions}
      </div>
      {detail.payments.length === 0 ? (
        <p className="rounded-lg border border-neutral-200 bg-card px-4 py-4 text-sm text-neutral-600">
          No payments yet.
        </p>
      ) : (
        <div className="rounded-lg border border-neutral-200 bg-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={`${HEAD} pl-4`}>Receipt</TableHead>
                <TableHead className={HEAD}>Date</TableHead>
                <TableHead className={HEAD}>Method</TableHead>
                <TableHead className={HEAD_RIGHT}>Amount</TableHead>
                <TableHead className={HEAD}>Proof</TableHead>
                {canVoid ? <TableHead className="w-16 pr-4"><span className="sr-only">Actions</span></TableHead> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {detail.payments.map((p) => (
                <TableRow key={p.id} className="h-9">
                  <TableCell className="pl-4 font-mono tabular-nums">
                    {p.status === "posted" ? (
                      <Link
                        href={`/admissions/${detail.header.id}/receipt/${p.id}`}
                        className="underline-offset-2 hover:underline"
                        aria-label={`Print receipt ${p.receiptNo}`}
                      >
                        {p.receiptNo}
                      </Link>
                    ) : (
                      <span className="line-through">{p.receiptNo}</span>
                    )}
                    {p.status === "voided" ? (
                      <span className="ml-2 font-sans text-xs text-neutral-600">voided: {p.voidReason}</span>
                    ) : null}
                  </TableCell>
                  <TableCell>{formatDate(p.paidOn)}</TableCell>
                  <TableCell>
                    {paymentMethodLabel(p.method)}
                    {p.paidDirectToAiou ? <span className="ml-2 text-xs text-neutral-600">paid to AIOU</span> : null}
                  </TableCell>
                  <TableCell className={`${MONEY} ${canVoid ? "" : "pr-4"} ${p.status === "voided" ? "text-neutral-600 line-through" : "font-medium"}`}>
                    {formatRupees(p.amount)}
                  </TableCell>
                  <TableCell>
                    {p.status === "posted" ? (
                      <PaymentProof admissionId={detail.header.id} paymentId={p.id} hasProof={p.hasProof} receiptNo={p.receiptNo} />
                    ) : null}
                  </TableCell>
                  {canVoid ? (
                    <TableCell className="pr-4 text-right">
                      {p.status === "posted" ? (
                        <VoidPayment admissionId={detail.header.id} paymentId={p.id} receiptNo={p.receiptNo} />
                      ) : null}
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  );
}

export function ObjectionsList({ detail, canEdit }: { detail: AdmissionDetail; canEdit: boolean }) {
  if (detail.objections.length === 0) return null;
  return (
    <section aria-labelledby="objections-heading" className="space-y-3">
      <h2 id="objections-heading" className="text-sm font-semibold">
        Objections
      </h2>
      <ul className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-card">
        {detail.objections.map((o) => (
          <li key={o.id} className="px-4 py-3 text-sm">
            <p>{o.note}</p>
            <p className="mt-0.5 text-xs text-neutral-600">
              {formatDate(o.objectedOn)}, {o.resolvedAt ? `resolved ${formatDate(o.resolvedAt)}` : "not resolved"}
            </p>
            {canEdit && !o.resolvedAt ? (
              <ResolveObjection admissionId={detail.header.id} objectionId={o.id} />
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Money returned to the student. Shown to the owner, and to anyone once a refund exists. */
export function RefundsSection({
  detail,
  owner,
  today,
}: {
  detail: AdmissionDetail;
  owner: boolean;
  today: string;
}) {
  if (!owner && detail.refunds.length === 0) return null;
  return (
    <section aria-labelledby="refunds-heading" className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id="refunds-heading" className="text-sm font-semibold">
          Money returned
        </h2>
        {owner ? <RecordRefund admissionId={detail.header.id} today={today} /> : null}
      </div>
      {detail.refunds.length === 0 ? (
        <p className="rounded-lg border border-neutral-200 bg-card px-4 py-4 text-sm text-neutral-600">
          No money has been returned.
        </p>
      ) : (
        <ul className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-card">
          {detail.refunds.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
              <div className="min-w-0">
                <p className={r.status === "voided" ? "line-through" : "font-medium"}>
                  {formatDate(r.returnedOn)}, {paymentMethodLabel(r.method)}
                </p>
                <p className="truncate text-xs text-neutral-600">
                  {r.status === "voided" ? `Voided: ${r.voidReason ?? ""}` : (r.note ?? "")}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className={`font-mono tabular-nums ${r.status === "voided" ? "text-neutral-600 line-through" : "font-medium"}`}>
                  {formatRupees(r.amount)}
                </span>
                {owner && r.status === "posted" ? <VoidRefund admissionId={detail.header.id} refundId={r.id} /> : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
