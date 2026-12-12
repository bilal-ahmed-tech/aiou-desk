"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { saveVoucherCopy } from "@/app/(app)/admissions/[id]/voucher/actions";
import { AiouLogo } from "@/components/brand/aiou-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DuplicateBadge } from "@/components/voucher/duplicate-badge";
import { downloadNodeAsPng, downloadPdfFile } from "@/components/voucher/export-files";
import { VoucherPdfDoc, issuedByText, type IssuedBy } from "@/components/voucher/pdf-docs";
import { paymentMethodLabel } from "@/data/payment-methods";
import type { AdmissionDetail } from "@/lib/admission-detail";
import { formatDate, formatRupees } from "@/lib/format";
import { DEFAULT_OPTIONS, buildVoucher, isDuplicateCopy, splitLabel, type VoucherOptions } from "@/lib/voucher";

type BoolKey = Exclude<keyof VoucherOptions, "paidToName">;

const CHOICES: readonly { key: BoolKey; label: string; hint?: string }[] = [
  { key: "student", label: "Student name" },
  { key: "programme", label: "Programme" },
  { key: "fees", label: "All fees", hint: "Each fee with what was paid and what is left." },
  { key: "pendingOnly", label: "Pending fees only", hint: "Used when All fees is off." },
  { key: "payments", label: "Payments received", hint: "Date, method, receipt and which semester each installment paid. Voided ones never print." },
  { key: "totals", label: "Totals and remaining fee" },
  { key: "date", label: "Print date" },
  { key: "paidTo", label: "Paid to line", hint: "A line at the bottom with a name." },
];

const OFFICE_CHOICE = { key: "officeCopy", label: "Office copy", hint: "Also shows the AIOU fee and your commission. Not for the student." } as const;

const CELL = "border-b border-neutral-300 px-2 py-1.5";
const NUM = `${CELL} text-right font-mono tabular-nums`;

export function VoucherBuilder({
  detail,
  today,
  initialPaidTo,
  issuedBy,
  printedBefore,
}: {
  detail: AdmissionDetail;
  today: string;
  initialPaidTo: string;
  issuedBy: IssuedBy;
  /** How many vouchers of each copy were already saved before this visit. */
  printedBefore: { student: number; office: number };
}) {
  const [options, setOptions] = useState<VoucherOptions>({ ...DEFAULT_OPTIONS, paidToName: initialPaidTo });
  const [printedNow, setPrintedNow] = useState({ student: 0, office: 0 });
  const [exporting, setExporting] = useState<"image" | "pdf" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const articleRef = useRef<HTMLElement | null>(null);
  const voucher = buildVoucher(detail, options);
  const copy = options.officeCopy ? "office" : "student";
  const isDuplicate = isDuplicateCopy(printedBefore[copy], printedNow[copy]);
  const fileBase = options.officeCopy ? "fee-voucher-office" : "fee-voucher";

  const toggle = (key: BoolKey) => setOptions((o) => ({ ...o, [key]: !o[key] }));

  function print() {
    setError(null);
    start(async () => {
      const result = await saveVoucherCopy({ admissionId: detail.header.id, options });
      // The print still goes ahead if the copy could not be kept; the person is told.
      if (!result.ok) setError(`The copy could not be saved (${result.error}). It will still print.`);
      try {
        window.localStorage.setItem("aiou-desk:paid-to", options.paidToName);
      } catch {
        /* storage can be blocked; the name just will not be remembered */
      }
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
        <VoucherPdfDoc voucher={voucher} date={formatDate(today)} duplicate={isDuplicate} issuedBy={issuedBy} />,
        `${fileBase}.pdf`,
      );
    } catch {
      setError("The PDF could not be made. Try Print instead.");
    } finally {
      setExporting(null);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)] print:block">
      <aside className="h-fit space-y-4 rounded-xl border border-border bg-card p-4 print:hidden">
        <div>
          <Link href={`/admissions/${detail.header.id}`} className="text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">
            Back to the admission
          </Link>
          <h1 className="mt-2 text-xl font-semibold tracking-tight">Fee voucher</h1>
          <p className="mt-1 text-sm text-muted-foreground">Tick what should print.</p>
        </div>
        <fieldset className="space-y-2.5">
          <legend className="sr-only">What to print</legend>
          {(detail.money.aiouTotal === null ? CHOICES : [...CHOICES, OFFICE_CHOICE]).map((choice) => (
            <label key={choice.key} className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 size-4 accent-[var(--color-brand-600)]"
                checked={options[choice.key]}
                onChange={() => toggle(choice.key)}
              />
              <span>
                {choice.label}
                {choice.hint ? <span className="block text-xs text-muted-foreground">{choice.hint}</span> : null}
              </span>
            </label>
          ))}
        </fieldset>
        {options.paidTo ? (
          <div className="space-y-1.5">
            <label htmlFor="paid-to" className="text-sm font-medium">
              Name on the Paid to line
            </label>
            <Input id="paid-to" maxLength={80} value={options.paidToName} onChange={(e) => setOptions((o) => ({ ...o, paidToName: e.target.value }))} />
          </div>
        ) : null}
        {error ? (
          <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
            {error}
          </p>
        ) : null}
        <div className="space-y-2 border-t border-border pt-3">
          <Button onClick={print} disabled={pending} className="w-full">
            {pending ? "Preparing…" : isDuplicate ? "Print another copy" : "Print voucher"}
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
        aria-label="Voucher preview"
        className="mx-auto w-full max-w-[210mm] rounded-lg border border-neutral-200 bg-white p-8 text-neutral-900 print:max-w-none print:rounded-none print:border-0 print:p-0"
      >
        <header className="flex flex-col items-center gap-2 border-b-2 border-neutral-900 pb-4 text-center">
          <AiouLogo height={56} />
          <h2 className="text-lg font-semibold">{voucher.office ? "Fee voucher, office copy" : "Fee voucher"}</h2>
          {isDuplicate ? <DuplicateBadge /> : null}
          {options.date ? <p className="text-sm text-neutral-700">{formatDate(today)}</p> : null}
        </header>

        {voucher.studentName !== null || voucher.programme !== null ? (
          <dl className="mt-4 space-y-1 text-sm">
            {voucher.studentName !== null ? (
              <div className="flex gap-3">
                <dt className="w-28 text-neutral-700">Student</dt>
                <dd className="font-medium">
                  {voucher.studentName}
                  {voucher.fatherName ? `, son or daughter of ${voucher.fatherName}` : ""}
                </dd>
              </div>
            ) : null}
            {voucher.programme !== null ? (
              <div className="flex gap-3">
                <dt className="w-28 text-neutral-700">Programme</dt>
                <dd className="font-medium">{voucher.programme}</dd>
              </div>
            ) : null}
          </dl>
        ) : null}

        {voucher.fees !== null ? (
          <section className="mt-5">
            <h3 className="mb-1 text-sm font-semibold">{options.fees ? "Fees" : "Pending fees"}</h3>
            {voucher.fees.length === 0 ? (
              <p className="text-sm text-neutral-700">Nothing is pending.</p>
            ) : (
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="text-left text-xs text-neutral-700">
                    <th className={CELL}>Fee</th>
                    <th className={`${CELL} text-right`}>Amount</th>
                    <th className={`${CELL} text-right`}>Paid</th>
                    <th className={`${CELL} text-right`}>Remaining</th>
                  </tr>
                </thead>
                <tbody>
                  {voucher.fees.map((line) => (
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
              </table>
            )}
          </section>
        ) : null}

        {voucher.payments !== null ? (
          <section className="mt-5">
            <h3 className="mb-1 text-sm font-semibold">Payments received</h3>
            {voucher.payments.length === 0 ? (
              <p className="text-sm text-neutral-700">No payments yet.</p>
            ) : (
              <table className="w-full border-collapse text-sm">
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
                  {voucher.payments.map((p) => (
                    <tr key={p.receiptNo}>
                      <td className={`${CELL} font-mono`}>{p.receiptNo}</td>
                      <td className={CELL}>{formatDate(p.paidOn)}</td>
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
              </table>
            )}
          </section>
        ) : null}

        {voucher.totals !== null ? (
          <dl className="mt-5 ml-auto w-full max-w-xs space-y-1 text-sm">
            <div className="flex justify-between"><dt>Total fee</dt><dd className="font-mono tabular-nums">{formatRupees(voucher.totals.due)}</dd></div>
            <div className="flex justify-between"><dt>Paid</dt><dd className="font-mono tabular-nums">{formatRupees(voucher.totals.paid)}</dd></div>
            <div className="flex justify-between border-t-2 border-neutral-900 pt-1 text-base font-semibold"><dt>Remaining fee</dt><dd className="font-mono tabular-nums">{formatRupees(voucher.totals.remaining)}</dd></div>
            {voucher.totals.credit > 0 ? (
              <div className="flex justify-between text-neutral-700"><dt>Credit kept</dt><dd className="font-mono tabular-nums">{formatRupees(voucher.totals.credit)}</dd></div>
            ) : null}
          </dl>
        ) : null}

        {voucher.office !== null ? (
          <dl className="mt-5 ml-auto w-full max-w-xs space-y-1 border-t border-neutral-400 pt-2 text-sm text-neutral-700">
            <div className="flex justify-between"><dt>AIOU fee total</dt><dd className="font-mono tabular-nums">{formatRupees(voucher.office.aiouTotal)}</dd></div>
            {voucher.office.commission !== null ? (
              <div className="flex justify-between"><dt>Commission</dt><dd className="font-mono tabular-nums">{formatRupees(voucher.office.commission)}</dd></div>
            ) : null}
          </dl>
        ) : null}

        {voucher.paidTo !== null ? (
          <p className="mt-10 text-sm">
            Paid to: <span className="inline-block min-w-48 border-b border-neutral-900 px-1 font-medium">{voucher.paidTo}</span>
          </p>
        ) : null}

        <p className="mt-8 border-t border-neutral-400 pt-2 text-xs text-neutral-600">
          Issued by {issuedByText(issuedBy)}
        </p>
      </article>
    </div>
  );
}
