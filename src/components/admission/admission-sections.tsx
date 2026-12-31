import { termWord } from "@/lib/terms";
import Link from "next/link";
import { CheckCircle2, CircleAlert, Inbox } from "lucide-react";
import { RecordRefund, VoidRefund } from "@/components/admission/refund-controls";
import { ResolveObjection } from "@/components/admission/workflow-dialogs";
import { EditFee } from "@/components/admission/fee-edit-controls";
import { FeeDueDate } from "@/components/admission/fee-due-date";
import { PaymentProof } from "@/components/admission/payment-proof";
import { MovePayment, VoidPayment } from "@/components/admission/payment-actions";
import { SectionShell } from "@/components/admission/section-shell";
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
import { Badge } from "@/components/ui/badge";
import { CANCEL_REASONS, DELIVERY_MODES, labelOf } from "@/data/labels";
import { paymentMethodLabel } from "@/data/payment-methods";
import type { AdmissionDetail } from "@/lib/admission-detail";
import { dueState, dueText } from "@/lib/due-dates";
import { formatDate, formatRupees, todayInPakistan } from "@/lib/format";
import { formatSession } from "@/lib/sessions";

const HEAD = "text-xs font-medium tracking-wide text-muted-foreground uppercase";
const HEAD_RIGHT = `${HEAD} text-right`;
const MONEY = "text-right font-mono tabular-nums";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 min-[360px]:grid-cols-[7.5rem_minmax(0,1fr)] min-[360px]:gap-3 py-2.5 text-sm sm:grid-cols-[9rem_minmax(0,1fr)]">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-foreground">{children}</dd>
    </div>
  );
}

export function AdmissionFacts({ detail }: { detail: AdmissionDetail }) {
  const h = detail.header;
  return (
    <SectionShell id="facts-heading" title="Admission">
      <dl className="divide-y divide-border">
        <Row label="Student">
          <Link
            href={`/students/${h.studentId}`}
            className="font-medium text-foreground underline-offset-2 hover:text-brand-700 hover:underline dark:hover:text-brand-300"
          >
            {h.studentName}
          </Link>
          <span className="text-muted-foreground">, son or daughter of {h.fatherName}</span>
        </Row>
        <Row label="Phone">
          <span className="font-mono tabular-nums">{h.phone}</span>
        </Row>
        <Row label="Programme">{h.programmeName}</Row>
        <Row label="Delivery">
          {labelOf(DELIVERY_MODES, h.deliveryMode)}
          {h.campusCode ? `, ${h.campusCode}` : ""}
        </Row>
        <Row label="Starts">{formatSession(h.startSession)}</Row>
        <Row label="Semesters">{h.semesterCount}</Row>
        <Row label="Status">
          <StatusBadge status={h.status} />
          {h.status === "cancelled" && h.cancelReason ? (
            <span className="ml-2 text-muted-foreground">
              {labelOf(CANCEL_REASONS, h.cancelReason)}
              {h.cancelNote ? `: ${h.cancelNote}` : ""}
            </span>
          ) : null}
        </Row>
        {h.submittedOn ? <Row label="Form date">{formatDate(h.submittedOn)}</Row> : null}
        {h.confirmedOn ? <Row label="Confirmed on">{formatDate(h.confirmedOn)}</Row> : null}
        <Row label="AIOU student ID">
          {h.aiouStudentId ? (
            <span className="font-mono tabular-nums">{h.aiouStudentId}</span>
          ) : (
            <span className="text-muted-foreground">Not given yet</span>
          )}
        </Row>
        {h.needsCheck ? (
          <Row label="Check">
            {h.checkedAt ? `Checked ${formatDate(h.checkedAt)}` : "Waiting for a check"}
          </Row>
        ) : null}
        {h.notes ? <Row label="Notes">{h.notes}</Row> : null}
      </dl>
    </SectionShell>
  );
}

export function MoneyTiles({ detail, owner = false }: { detail: AdmissionDetail; owner?: boolean }) {
  const m = detail.money;
  const showAiou = owner && m.aiouTotal !== null;
  return (
    <div className="flex flex-wrap gap-3 *:min-w-[9.5rem] *:flex-1 *:basis-[9.5rem] *:first:basis-[14rem]">
      <StatTile
        label="Balance due"
        value={formatRupees(m.balance)}
        tone={m.balance > 0 ? "negative" : "default"}
        size="large"
      />
      <StatTile label="Collected" value={formatRupees(m.paid)} />
      {m.totalDiscount > 0 ? (
        <StatTile
          label="Fees due"
          value={formatRupees(m.totalDue)}
          hint={`After a discount of ${formatRupees(m.totalDiscount)}.`}
        />
      ) : (
        <StatTile label="Fees due" value={formatRupees(m.totalDue)} />
      )}
      {showAiou ? <StatTile label="AIOU fees" value={formatRupees(m.aiouTotal ?? 0)} /> : null}
      {m.commission === null ? (
        m.credit > 0 ? (
          <StatTile
            label="Credit"
            value={formatRupees(m.credit)}
            hint="Paid beyond the fees so far."
          />
        ) : null
      ) : (
        <StatTile
          label="Commission"
          value={formatRupees(m.commission)}
          tone={m.commission >= 0 ? "positive" : "negative"}
        />
      )}
    </div>
  );
}

export function FeesTable({
  detail,
  actions,
  canEdit = false,
  canSetDueDate = false,
}: {
  detail: AdmissionDetail;
  actions?: React.ReactNode;
  /** The owner can edit what the student pays for a fee. */
  canEdit?: boolean;
  /** Anyone on the team can set the date a student promised to pay the rest by. */
  canSetDueDate?: boolean;
}) {
  const today = todayInPakistan(new Date());
  const showDiscount = detail.fees.some((fee) => fee.discount > 0);
  const pending = detail.header.semesterCount - detail.fees.filter((f) => f.kind === "semester").length;
  return (
    <SectionShell
      id="fees-heading"
      title="Fees"
      flush
      actions={
        <>
          {actions}
          {detail.allYearsEntered || detail.header.status === "cancelled" ? null : (
            <Link
              href={`/admissions/${detail.header.id}/next-year`}
              className="inline-flex min-h-6 items-center text-sm font-medium text-brand-700 underline-offset-2 hover:underline dark:text-brand-300"
            >
              Add next year ({pending} {termWord(detail.header.termsPerYear, pending)} not entered)
            </Link>
          )}
        </>
      }
    >
      <div className="@container">
      <ul className="divide-y divide-border @2xl:hidden">
        {detail.fees.map((fee) => (
          <li key={fee.id} className="px-4 py-3 text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <p className="min-w-0 font-medium text-foreground">
                {fee.description}
                {fee.sessionCode ? (
                  <span className="ml-2 text-xs font-normal text-muted-foreground">{formatSession(fee.sessionCode)}</span>
                ) : null}
                {fee.isDue ? null : (
                  <span className="ml-2 text-xs font-normal text-muted-foreground">not due yet</span>
                )}
              </p>
              <p className="shrink-0 text-right font-mono font-medium tabular-nums">
                {formatRupees(fee.remaining)}
                <span className="ml-1 font-sans text-xs font-normal text-muted-foreground">left</span>
              </p>
            </div>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              Fee {formatRupees(fee.studentFee)}
              {fee.discount > 0 ? ` · Discount −${formatRupees(fee.discount)}` : ""}
              {` · Paid ${formatRupees(fee.paid)}`}
            </p>
            <FeeDueLine fee={fee} admissionId={detail.header.id} today={today} canSet={canSetDueDate} />
            {canEdit ? (
              <div className="mt-1">
                <EditFee
                  admissionId={detail.header.id}
                  feeItemId={fee.id}
                  label={fee.description}
                  current={fee.studentFee}
                />
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      <div className="hidden @2xl:block">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={`${HEAD} pl-4`}>Fee</TableHead>
            <TableHead className={HEAD_RIGHT}>Amount</TableHead>
            {showDiscount ? <TableHead className={HEAD_RIGHT}>Discount</TableHead> : null}
            <TableHead className={HEAD_RIGHT}>Paid</TableHead>
            <TableHead className={`${HEAD_RIGHT} ${canEdit ? "" : "pr-4"}`}>Remaining</TableHead>
            {canEdit ? (
              <TableHead className="w-14 pr-4">
                <span className="sr-only">Actions</span>
              </TableHead>
            ) : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {detail.fees.map((fee) => (
            <TableRow key={fee.id} className="h-10 hover:bg-muted/30 transition-colors">
              <TableCell className="pl-4">
                <span className="font-medium text-foreground">{fee.description}</span>
                {fee.sessionCode ? (
                  <span className="ml-2 text-xs text-muted-foreground">{formatSession(fee.sessionCode)}</span>
                ) : null}
                {fee.isDue ? null : (
                  <span className="ml-2 text-xs text-muted-foreground">not due yet</span>
                )}
                <FeeDueLine fee={fee} admissionId={detail.header.id} today={today} canSet={canSetDueDate} />
              </TableCell>
              <TableCell className={MONEY}>{formatRupees(fee.studentFee)}</TableCell>
              {showDiscount ? (
                <TableCell className={MONEY}>
                  {fee.discount > 0 ? `−${formatRupees(fee.discount)}` : "–"}
                </TableCell>
              ) : null}
              <TableCell className={MONEY}>{formatRupees(fee.paid)}</TableCell>
              <TableCell className={`${MONEY} ${canEdit ? "" : "pr-4"} font-medium`}>
                {formatRupees(fee.remaining)}
              </TableCell>
              {canEdit ? (
                <TableCell className="pr-4 text-right">
                  <EditFee
                    admissionId={detail.header.id}
                    feeItemId={fee.id}
                    label={fee.description}
                    current={fee.studentFee}
                  />
                </TableCell>
              ) : null}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      </div>
      </div>
    </SectionShell>
  );
}

/** Second line of a fee row: when the rest is promised, in red once it is late. */
function FeeDueLine({
  fee,
  admissionId,
  today,
  canSet,
}: {
  fee: AdmissionDetail["fees"][number];
  admissionId: string;
  today: string;
  canSet: boolean;
}) {
  if (fee.remaining <= 0) return null;
  const state = dueState(fee.dueDate, fee.remaining, today);
  const text = dueText(fee.dueDate, state);
  if (text === "" && !canSet) return null;
  return (
    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs">
      {text === "" ? null : (
        <span
          className={
            state.kind === "overdue"
              ? "font-medium text-danger-700 dark:text-danger-300"
              : "text-muted-foreground"
          }
        >
          {text}
          {state.kind === "overdue" ? ` (${state.days} ${state.days === 1 ? "day" : "days"} late)` : ""}
        </span>
      )}
      {canSet ? (
        <FeeDueDate
          admissionId={admissionId}
          feeItemId={fee.id}
          label={fee.description}
          current={fee.dueDate}
          today={today}
        />
      ) : null}
    </div>
  );
}

export function PaymentsTable({
  detail,
  canVoid,
  canMove = false,
  actions,
}: {
  detail: AdmissionDetail;
  canVoid: boolean;
  /** The owner can move a payment to another admission. */
  canMove?: boolean;
  actions: React.ReactNode;
}) {
  const showActions = detail.header.status !== "cancelled" && detail.payments.length > 0;
  return (
    <SectionShell
      id="payments-heading"
      title="Payments"
      flush
      actions={showActions ? actions : undefined}
    >
      {detail.payments.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-5">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Inbox aria-hidden="true" className="size-4" />
            No payments yet.
          </p>
          {detail.header.status === "cancelled" ? null : (
            <span className="flex items-center gap-2">{actions}</span>
          )}
        </div>
      ) : (
        <div className="@container">
        <ul className="divide-y divide-border @2xl:hidden">
          {detail.payments.map((p) => (
            <li key={p.id} className="px-4 py-3 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <p className="min-w-0 font-mono tabular-nums">
                  {p.status === "posted" ? (
                    <Link
                      href={`/admissions/${detail.header.id}/receipt/${p.id}`}
                      className="font-medium text-foreground underline-offset-2 hover:underline"
                      aria-label={`Print receipt ${p.receiptNo}`}
                    >
                      {p.receiptNo}
                    </Link>
                  ) : (
                    <span className="text-muted-foreground line-through">{p.receiptNo}</span>
                  )}
                  {p.status === "voided" ? (
                    <Badge variant="destructive" className="ml-2">
                      Cancelled
                    </Badge>
                  ) : null}
                </p>
                <p
                  className={`shrink-0 text-right font-mono tabular-nums ${
                    p.status === "voided" ? "text-muted-foreground line-through" : "font-medium text-foreground"
                  }`}
                >
                  {formatRupees(p.amount)}
                </p>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {formatDate(p.paidOn)} · {paymentMethodLabel(p.method)}
                {p.paidDirectToAiou ? " · paid to AIOU" : ""}
              </p>
              {p.status === "voided" && p.voidReason ? (
                <p className="mt-0.5 text-xs text-muted-foreground">{p.voidReason}</p>
              ) : null}
              {p.status === "posted" ? (
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <PaymentProof
                    admissionId={detail.header.id}
                    paymentId={p.id}
                    hasProof={p.hasProof}
                    receiptNo={p.receiptNo}
                  />
                  {canMove ? (
                    <MovePayment
                      admissionId={detail.header.id}
                      studentId={detail.header.studentId}
                      paymentId={p.id}
                      receiptNo={p.receiptNo}
                    />
                  ) : null}
                  {canVoid ? (
                    <VoidPayment admissionId={detail.header.id} paymentId={p.id} receiptNo={p.receiptNo} />
                  ) : null}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
        <div className="hidden @2xl:block">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className={`${HEAD} pl-4`}>Receipt</TableHead>
              <TableHead className={HEAD}>Date</TableHead>
              <TableHead className={HEAD}>Method</TableHead>
              <TableHead className={HEAD_RIGHT}>Amount</TableHead>
              <TableHead className={HEAD}>Proof</TableHead>
              {canVoid || canMove ? (
                <TableHead className="w-28 pr-4">
                  <span className="sr-only">Actions</span>
                </TableHead>
              ) : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {detail.payments.map((p) => (
              <TableRow key={p.id} className="h-10 hover:bg-muted/30 transition-colors">
                <TableCell className="pl-4 font-mono tabular-nums">
                  {p.status === "posted" ? (
                    <Link
                      href={`/admissions/${detail.header.id}/receipt/${p.id}`}
                      className="font-medium text-foreground underline-offset-2 hover:text-brand-700 hover:underline dark:hover:text-brand-300"
                      aria-label={`Print receipt ${p.receiptNo}`}
                    >
                      {p.receiptNo}
                    </Link>
                  ) : (
                    <span className="text-muted-foreground line-through">{p.receiptNo}</span>
                  )}
                  {p.status === "voided" ? (
                    <Badge variant="destructive" className="ml-2">
                      Cancelled
                    </Badge>
                  ) : null}
                  {p.status === "voided" && p.voidReason ? (
                    <span className="ml-2 font-sans text-xs text-muted-foreground">{p.voidReason}</span>
                  ) : null}
                </TableCell>
                <TableCell className="text-muted-foreground">{formatDate(p.paidOn)}</TableCell>
                <TableCell>
                  {paymentMethodLabel(p.method)}
                  {p.paidDirectToAiou ? (
                    <span className="ml-2 text-xs text-muted-foreground">paid to AIOU</span>
                  ) : null}
                </TableCell>
                <TableCell
                  className={`${MONEY} ${canVoid || canMove ? "" : "pr-4"} ${
                    p.status === "voided"
                      ? "text-muted-foreground line-through"
                      : "font-medium text-foreground"
                  }`}
                >
                  {formatRupees(p.amount)}
                </TableCell>
                <TableCell>
                  {p.status === "posted" ? (
                    <PaymentProof
                      admissionId={detail.header.id}
                      paymentId={p.id}
                      hasProof={p.hasProof}
                      receiptNo={p.receiptNo}
                    />
                  ) : null}
                </TableCell>
                {canVoid || canMove ? (
                  <TableCell className="pr-4 text-right">
                    {p.status === "posted" ? (
                      <span className="flex items-center justify-end gap-1">
                        {canMove ? (
                          <MovePayment
                            admissionId={detail.header.id}
                            studentId={detail.header.studentId}
                            paymentId={p.id}
                            receiptNo={p.receiptNo}
                          />
                        ) : null}
                        {canVoid ? (
                          <VoidPayment
                            admissionId={detail.header.id}
                            paymentId={p.id}
                            receiptNo={p.receiptNo}
                          />
                        ) : null}
                      </span>
                    ) : null}
                  </TableCell>
                ) : null}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        </div>
        </div>
      )}
    </SectionShell>
  );
}

export function ObjectionsList({
  detail,
  canEdit,
}: {
  detail: AdmissionDetail;
  canEdit: boolean;
}) {
  if (detail.objections.length === 0) return null;
  return (
    <SectionShell id="objections-heading" title="Objections">
      <ul className="space-y-3">
        {detail.objections.map((o) => {
          const resolved = o.resolvedAt !== null;
          return (
            <li key={o.id} className="flex gap-3">
              <span
                className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full ${
                  resolved
                    ? "bg-success-50 text-success-700 dark:bg-success-50/60 dark:text-success-300"
                    : "bg-warning-50 text-warning-700 dark:bg-warning-50/60 dark:text-warning-300"
                }`}
                aria-hidden="true"
              >
                {resolved ? <CheckCircle2 className="size-3.5" /> : <CircleAlert className="size-3.5" />}
              </span>
              <div className="min-w-0 flex-1 text-sm">
                <p className="text-foreground">{o.note}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {formatDate(o.objectedOn)},{" "}
                  {o.resolvedAt
                    ? `${o.resolution === "not_fixed" ? "closed, not fixed" : "fixed"} ${formatDate(o.resolvedAt)}`
                    : "still open"}
                </p>
                {o.resolutionNote ? (
                  <p className="mt-1 rounded-md bg-muted px-2.5 py-1.5 text-xs text-foreground">
                    {o.resolutionNote}
                  </p>
                ) : null}
                {canEdit && o.resolvedAt === null ? (
                  <div className="mt-1.5">
                    <ResolveObjection admissionId={detail.header.id} objectionId={o.id} />
                  </div>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </SectionShell>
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
    <SectionShell
      id="refunds-heading"
      title="Money returned"
      actions={owner ? <RecordRefund admissionId={detail.header.id} today={today} /> : undefined}
    >
      {detail.refunds.length === 0 ? (
        <p className="text-sm text-muted-foreground">No money has been returned.</p>
      ) : (
        <ul className="divide-y divide-border">
          {detail.refunds.map((r) => (
            <li
              key={r.id}
              className="flex items-center justify-between gap-3 py-2.5 text-sm first:pt-0 last:pb-0"
            >
              <div className="min-w-0">
                <p className={r.status === "voided" ? "text-muted-foreground line-through" : "font-medium text-foreground"}>
                  {formatDate(r.returnedOn)}, {paymentMethodLabel(r.method)}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {r.status === "voided" ? `Cancelled: ${r.voidReason ?? ""}` : (r.note ?? "")}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={`font-mono tabular-nums ${
                    r.status === "voided" ? "text-muted-foreground line-through" : "font-medium text-foreground"
                  }`}
                >
                  {formatRupees(r.amount)}
                </span>
                {owner && r.status === "posted" ? (
                  <VoidRefund admissionId={detail.header.id} refundId={r.id} />
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </SectionShell>
  );
}
