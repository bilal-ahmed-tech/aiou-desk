"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { saveReceiptCopy } from "@/app/(app)/admissions/[id]/receipt/[paymentId]/actions";
import { AiouLogo } from "@/components/brand/aiou-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DuplicateBadge } from "@/components/voucher/duplicate-badge";
import { downloadNodeAsPng, downloadPdfFile } from "@/components/voucher/export-files";
import { issuedByLine, type IssuedBy } from "@/lib/issued-by";
import { paymentMethodLabel } from "@/data/payment-methods";
import type { AdmissionDetail, PaymentLine } from "@/lib/admission-detail";
import { formatDate, formatRupees } from "@/lib/format";

export function ReceiptView({
  detail,
  payment,
  today,
  initialPaidTo,
  issuedBy,
  printedBefore,
}: {
  detail: AdmissionDetail;
  payment: PaymentLine;
  today: string;
  initialPaidTo: string;
  issuedBy: IssuedBy;
  /** The receipt's saved print count before this visit; 0 when never printed. */
  printedBefore: number;
}) {
  const [showRemaining, setShowRemaining] = useState(true);
  const [showMethod, setShowMethod] = useState(true);
  const [showPaidTo, setShowPaidTo] = useState(false);
  const [showIssuerName, setShowIssuerName] = useState(true);
  const [showIssuerPhone, setShowIssuerPhone] = useState(true);
  const [paidTo, setPaidTo] = useState(initialPaidTo);
  const [printedNow, setPrintedNow] = useState(0);
  const [exporting, setExporting] = useState<"image" | "pdf" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const articleRef = useRef<HTMLElement | null>(null);
  const isDuplicate = printedBefore + printedNow > 0;
  const issuedByShown = issuedByLine(issuedBy, { name: showIssuerName, phone: showIssuerPhone });

  function print() {
    setError(null);
    start(async () => {
      const result = await saveReceiptCopy({ admissionId: detail.header.id, paymentId: payment.id });
      if (!result.ok) setError(`The copy could not be saved (${result.error}). It will still print.`);
      window.print();
      if (result.ok) setPrintedNow((n) => n + 1);
    });
  }

  async function saveImage() {
    const node = articleRef.current;
    if (!node) return;
    setError(null);
    setExporting("image");
    try {
      await downloadNodeAsPng(node, `${payment.receiptNo}.png`);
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
          const { ReceiptPdfDoc } = await import("@/components/voucher/pdf-docs");
          return (
          <ReceiptPdfDoc
            receiptNo={payment.receiptNo}
            paidOn={payment.paidOn}
            method={payment.method}
            amount={payment.amount}
            remaining={showRemaining ? detail.money.balance : null}
            studentName={detail.header.studentName}
            programme={detail.header.programmeName}
            paidTo={showPaidTo ? paidTo : null}
            date={formatDate(today)}
            duplicate={isDuplicate}
            issuedBy={issuedByShown}
            showMethod={showMethod}
          />
          );
        },
        `${payment.receiptNo}.pdf`,
      );
    } catch {
      setError("The PDF could not be made. Try Print instead.");
    } finally {
      setExporting(null);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)] print:block">
      <aside aria-label="Print options" className="h-fit space-y-4 rounded-xl border border-border bg-card p-4 print:hidden">
        <div>
          <Link href={`/admissions/${detail.header.id}`} className="text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">
            Back to the admission
          </Link>
          <h1 className="mt-2 text-xl font-semibold tracking-tight">Payment receipt</h1>
        </div>
        <fieldset className="space-y-2.5">
          <legend className="sr-only">What to print</legend>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-[var(--color-brand-600)]" checked={showRemaining} onChange={() => setShowRemaining((v) => !v)} />
            Remaining fee
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-[var(--color-brand-600)]" checked={showMethod} onChange={() => setShowMethod((v) => !v)} />
            Payment method
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-[var(--color-brand-600)]" checked={showPaidTo} onChange={() => setShowPaidTo((v) => !v)} />
            Paid to line
          </label>
        </fieldset>
        <fieldset className="space-y-2.5">
          <legend className="mb-2.5 text-sm font-medium text-foreground">Issued by line at the bottom</legend>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-[var(--color-brand-600)]" checked={showIssuerName} onChange={() => setShowIssuerName((v) => !v)} />
            Teacher name
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-[var(--color-brand-600)]" checked={showIssuerPhone} onChange={() => setShowIssuerPhone((v) => !v)} />
            Phone number
          </label>
          <p className="text-xs text-muted-foreground">Untick both to leave the line off.</p>
        </fieldset>
        {showPaidTo ? (
          <div className="space-y-1.5">
            <label htmlFor="receipt-paid-to" className="text-sm font-medium text-foreground">Name on the Paid to line</label>
            <Input id="receipt-paid-to" maxLength={80} value={paidTo} onChange={(e) => setPaidTo(e.target.value)} />
          </div>
        ) : null}
        {error ? <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">{error}</p> : null}
        <div className="space-y-2 border-t border-border pt-3">
          <Button onClick={print} disabled={pending} className="w-full">
            {pending ? "Preparing…" : isDuplicate ? "Print another copy" : "Print receipt"}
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
        aria-label="Receipt preview"
        className="mx-auto w-full max-w-[148mm] paper rounded-lg border border-neutral-200 bg-white p-8 text-neutral-900 print:max-w-none print:rounded-none print:border-0 print:p-0"
      >
        <header className="flex flex-col items-center gap-2 border-b-2 border-neutral-900 pb-4 text-center">
          <AiouLogo height={96} />
          <h2 className="text-lg font-semibold">Payment receipt</h2>
          {isDuplicate ? <DuplicateBadge /> : null}
          <p className="text-sm text-neutral-700">{formatDate(today)}</p>
        </header>
        <dl className="mt-4 space-y-1.5 text-sm">
          <Row label="Receipt no." value={<span className="font-mono">{payment.receiptNo}</span>} />
          <Row label="Student" value={detail.header.studentName} />
          <Row label="Programme" value={detail.header.programmeName} />
          <Row label="Paid on" value={formatDate(payment.paidOn)} />
          {showMethod ? <Row label="Method" value={paymentMethodLabel(payment.method)} /> : null}
        </dl>
        <dl className="mt-5 space-y-1 text-sm">
          <div className="flex justify-between border-t-2 border-neutral-900 pt-1 text-base font-semibold">
            <dt>Amount received</dt>
            <dd className="font-mono tabular-nums">{formatRupees(payment.amount)}</dd>
          </div>
          {showRemaining ? (
            <div className="flex justify-between">
              <dt>Remaining fee</dt>
              <dd className="font-mono tabular-nums">{formatRupees(detail.money.balance)}</dd>
            </div>
          ) : null}
        </dl>
        {showPaidTo ? (
          <p className="mt-10 border-t border-neutral-900 pt-1 text-sm">Paid to: {paidTo}</p>
        ) : null}
        {issuedByShown !== null ? (
          <p className="mt-8 border-t border-neutral-400 pt-2 text-xs text-neutral-600">Issued by {issuedByShown}</p>
        ) : null}
      </article>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <dt className="w-28 text-neutral-700">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
