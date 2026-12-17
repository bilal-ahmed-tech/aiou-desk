"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { saveStatementCopy } from "@/app/(app)/admissions/[id]/statement/actions";
import { DetailGrid } from "@/components/voucher/detail-grid";
import { AiouLogo } from "@/components/brand/aiou-logo";
import { Button } from "@/components/ui/button";
import { DuplicateBadge } from "@/components/voucher/duplicate-badge";
import { downloadNodeAsPng, downloadPdfFile } from "@/components/voucher/export-files";
import { issuedByText, type IssuedBy } from "@/lib/issued-by";
import { paymentMethodLabel } from "@/data/payment-methods";
import type { AdmissionDetail } from "@/lib/admission-detail";
import { formatDate, formatRupees } from "@/lib/format";
import { buildStatement, isDuplicateCopy, splitLabel } from "@/lib/voucher";

const CELL = "border-b border-neutral-300 px-2 py-1.5";
const NUM = `${CELL} text-right font-mono tabular-nums whitespace-nowrap`;

export function StatementView({
  detail,
  today,
  issuedBy,
  printedBefore,
}: {
  detail: AdmissionDetail;
  today: string;
  issuedBy: IssuedBy;
  /** How many statements of each copy were already saved before this visit. */
  printedBefore: { student: number; office: number };
}) {
  const [officeCopy, setOfficeCopy] = useState(false);
  const [printedNow, setPrintedNow] = useState({ student: 0, office: 0 });
  const [exporting, setExporting] = useState<"image" | "pdf" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const articleRef = useRef<HTMLElement | null>(null);
  const statement = buildStatement(detail, { officeCopy });
  const copy = officeCopy ? "office" : "student";
  const isDuplicate = isDuplicateCopy(printedBefore[copy], printedNow[copy]);
  const fileBase = officeCopy ? "statement-office" : "statement";

  function print() {
    setError(null);
    start(async () => {
      const result = await saveStatementCopy({ admissionId: detail.header.id, officeCopy });
      // The print still goes ahead if the copy could not be kept; the person is told.
      if (!result.ok) setError(`The copy could not be saved (${result.error}). It will still print.`);
      window.print();
      if (result.ok) setPrintedNow((n) => ({ ...n, [copy]: n[copy] + 1 }));
    });
  }

  async function saveImage() {
    const node = articleRef.current;
    if (!node) return;
    setError(null);
    setExporting("image");
    try {
      await downloadNodeAsPng(node, `${fileBase}.png`);
    } catch {
      setError("The picture could not be made. Try Print instead.");
    } finally {
      setExporting(null);
    }
  }

  async function savePdf() {
    setError(null);
    setExporting("pdf");
    try {
      await downloadPdfFile(
        async () => {
          const { StatementPdfDoc } = await import("@/components/voucher/pdf-docs");
          return <StatementPdfDoc statement={statement} date={formatDate(today)} duplicate={isDuplicate} issuedBy={issuedBy} />;
        },
        `${fileBase}.pdf`,
      );
    } catch {
      setError("The PDF could not be made. Try Print instead.");
    } finally {
      setExporting(null);
    }
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[18rem_minmax(0,1fr)] print:block">
      <aside aria-label="Print options" className="h-fit space-y-4 rounded-xl border border-border bg-card p-4 print:hidden">
        <div>
          <Link href={`/admissions/${detail.header.id}`} className="text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">
            Back to the admission
          </Link>
          <h1 className="mt-2 text-xl font-semibold tracking-tight">Statement</h1>
          <p className="mt-1 text-sm text-muted-foreground">Every fee and payment for this admission.</p>
        </div>
        <fieldset className="space-y-2.5">
          <legend className="sr-only">Which copy</legend>
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 size-4 accent-[var(--color-brand-600)]"
              checked={officeCopy}
              onChange={() => setOfficeCopy((v) => !v)}
            />
            <span>
              Office copy
              <span className="block text-xs text-muted-foreground">Also shows the AIOU fee and your commission. Not for the student.</span>
            </span>
          </label>
        </fieldset>
        {error ? (
          <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
            {error}
          </p>
        ) : null}
        <div className="space-y-2 border-t border-border pt-3">
          <Button onClick={print} disabled={pending} className="w-full">
            {pending ? "Preparing…" : isDuplicate ? "Print another copy" : "Print statement"}
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={saveImage} disabled={exporting !== null || pending}>
              {exporting === "image" ? "Making…" : "Save as image"}
            </Button>
            <Button variant="outline" onClick={savePdf} disabled={exporting !== null || pending}>
              {exporting === "pdf" ? "Making…" : "Save as PDF"}
            </Button>
          </div>
        </div>
      </aside>

      <article
        ref={articleRef}
        aria-label="Statement preview"
        className="@container mx-auto w-full max-w-[210mm] paper rounded-lg border border-neutral-200 bg-white p-4 text-neutral-900 sm:p-8 print:max-w-none print:rounded-none print:border-0 print:p-0"
      >
        <header className="flex flex-col items-center gap-2 border-b-2 border-neutral-900 pb-4 text-center">
          <AiouLogo height={56} />
          <h2 className="text-lg font-semibold">{statement.office ? "Statement, office copy" : "Statement"}</h2>
          {isDuplicate ? <DuplicateBadge /> : null}
          <p className="text-sm text-neutral-700">{formatDate(today)}</p>
        </header>

        <DetailGrid groups={[statement.student, statement.programme]} />

        <section className="mt-5">
          <h3 className="mb-1 text-sm font-semibold">Fees</h3>
          <ul aria-label="Fees" className="divide-y divide-neutral-300 border-y border-neutral-300 @lg:hidden print:hidden">
                {statement.fees.map((line) => (
                  <li key={line.description} className="py-2 text-sm">
                    <p className="flex items-baseline justify-between gap-3">
                      <span className="font-medium">{line.description}</span>
                      <span className="font-mono font-medium tabular-nums">{formatRupees(line.remaining)} <span className="font-sans text-xs font-normal text-neutral-700">left</span></span>
                    </p>
                    <p className="text-xs text-neutral-700">
                      Fee {formatRupees(line.fee - line.discount)} · Paid {formatRupees(line.paid)}
                    </p>
                    {line.dueDate !== null ? <p className="text-xs text-neutral-700">Pay the rest by {formatDate(line.dueDate)}</p> : null}
                  </li>
                ))}
              </ul>
              <div tabIndex={0} className="hidden overflow-x-auto focus-visible:outline-2 focus-visible:outline-ring @lg:block print:block print:overflow-visible"><table className="w-full border-collapse text-sm">
            <thead>
              <tr className="text-left text-xs text-neutral-700">
                <th className={CELL}>Fee</th>
                <th className={`${CELL} text-right`}>Amount</th>
                <th className={`${CELL} text-right`}>Paid</th>
                <th className={`${CELL} text-right`}>Remaining</th>
              </tr>
            </thead>
            <tbody>
              {statement.fees.map((line) => (
                <tr key={line.description}>
                  <td className={CELL}>
                    {line.description}
                    {line.dueDate !== null ? <span className="block text-xs text-neutral-700">Pay the rest by {formatDate(line.dueDate)}</span> : null}
                  </td>
                  <td className={NUM}>{formatRupees(line.fee - line.discount)}</td>
                  <td className={NUM}>{formatRupees(line.paid)}</td>
                  <td className={`${NUM} font-medium`}>{formatRupees(line.remaining)}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </section>

        <section className="mt-5">
          <h3 className="mb-1 text-sm font-semibold">Payments received</h3>
          {statement.payments.length === 0 ? (
            <p className="text-sm text-neutral-700">No payments yet.</p>
          ) : (
            <>
            <ul className="divide-y divide-neutral-300 border-y border-neutral-300 @xl:hidden print:hidden">
              {statement.payments.map((p) => (
                <li key={p.receiptNo} className="py-2 text-sm">
                  <p className="flex items-baseline justify-between gap-3">
                    <span className="font-mono">{p.receiptNo}</span>
                    <span className="font-mono font-medium tabular-nums">{formatRupees(p.amount)}</span>
                  </p>
                  <p className="text-xs text-neutral-700">
                    {formatDate(p.paidOn)} · {paymentMethodLabel(p.method)}
                    {p.hasProof ? " · Proof attached" : ""}
                  </p>
                  {p.splits.map((part) => (
                    <p key={part.fee} className="mt-0.5 text-xs">
                      {splitLabel(part)}: {formatRupees(part.amount)}
                      {part.leftForFee > 0 ? <span className="text-neutral-700"> ({formatRupees(part.leftForFee)} left)</span> : null}
                    </p>
                  ))}
                  {p.credit > 0 ? <p className="mt-0.5 text-xs text-neutral-700">Credit kept: {formatRupees(p.credit)}</p> : null}
                  <p className="mt-0.5 text-xs text-neutral-700">Balance after: {formatRupees(p.balanceAfter)}</p>
                </li>
              ))}
            </ul>
            <div tabIndex={0} className="hidden overflow-x-auto focus-visible:outline-2 focus-visible:outline-ring @xl:block print:block print:overflow-visible"><table className="min-w-[30rem] w-full border-collapse text-sm">
              <thead>
                <tr className="text-left text-xs text-neutral-700">
                  <th className={CELL}>Receipt</th>
                  <th className={CELL}>Date</th>
                  <th className={CELL}>Method</th>
                  <th className={CELL}>Paid toward</th>
                  <th className={`${CELL} text-right`}>Amount</th>
                  <th className={`${CELL} text-right`}>Balance after</th>
                </tr>
              </thead>
              <tbody>
                {statement.payments.map((p) => (
                  <tr key={p.receiptNo}>
                    <td className={`${CELL} font-mono whitespace-nowrap`}>{p.receiptNo}</td>
                    <td className={`${CELL} whitespace-nowrap`}>{formatDate(p.paidOn)}</td>
                    <td className={CELL}>
                      {paymentMethodLabel(p.method)}
                      {p.hasProof ? <span className="block text-xs text-neutral-700">Proof attached</span> : null}
                    </td>
                    <td className={CELL}>
                        {p.splits.map((part) => (
                          <span key={part.fee} className="block">
                            {splitLabel(part)}: {formatRupees(part.amount)}
                            {part.leftForFee > 0 ? <span className="block text-xs text-neutral-700">{formatRupees(part.leftForFee)} left</span> : null}
                          </span>
                        ))}
                        {p.credit > 0 ? <span className="block text-xs text-neutral-700">Credit kept: {formatRupees(p.credit)}</span> : null}
                      </td>
                      <td className={NUM}>{formatRupees(p.amount)}</td>
                    <td className={NUM}>{formatRupees(p.balanceAfter)}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
            </>
          )}
        </section>

        <dl className="mt-5 ml-auto w-full max-w-xs space-y-1 text-sm">
          <div className="flex justify-between"><dt>Total fee</dt><dd className="font-mono tabular-nums">{formatRupees(statement.totals.due)}</dd></div>
          <div className="flex justify-between"><dt>Paid</dt><dd className="font-mono tabular-nums">{formatRupees(statement.totals.paid)}</dd></div>
          <div className="flex justify-between border-t-2 border-neutral-900 pt-1 text-base font-semibold"><dt>Remaining fee</dt><dd className="font-mono tabular-nums">{formatRupees(statement.totals.remaining)}</dd></div>
          {statement.totals.credit > 0 ? (
            <div className="flex justify-between text-neutral-700"><dt>Credit kept</dt><dd className="font-mono tabular-nums">{formatRupees(statement.totals.credit)}</dd></div>
          ) : null}
        </dl>

        {statement.office !== null ? (
          <dl className="mt-5 ml-auto w-full max-w-xs space-y-1 border-t border-neutral-400 pt-2 text-sm text-neutral-700">
            <div className="flex justify-between"><dt>AIOU fee total</dt><dd className="font-mono tabular-nums">{formatRupees(statement.office.aiouTotal)}</dd></div>
            {statement.office.commission !== null ? (
              <div className="flex justify-between"><dt>Commission</dt><dd className="font-mono tabular-nums">{formatRupees(statement.office.commission)}</dd></div>
            ) : null}
          </dl>
        ) : null}

        <p className="mt-8 border-t border-neutral-400 pt-2 text-xs text-neutral-600">
          Issued by {issuedByText(issuedBy)}
        </p>
      </article>
    </div>
  );
}
