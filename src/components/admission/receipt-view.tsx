"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { saveReceiptCopy } from "@/app/(app)/admissions/[id]/receipt/[paymentId]/actions";
import { AiouLogo } from "@/components/brand/aiou-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { paymentMethodLabel } from "@/data/payment-methods";
import type { AdmissionDetail, PaymentLine } from "@/lib/admission-detail";
import { formatDate, formatRupees } from "@/lib/format";

export function ReceiptView({
  detail,
  payment,
  today,
  initialPaidTo,
  printedBefore,
}: {
  detail: AdmissionDetail;
  payment: PaymentLine;
  today: string;
  initialPaidTo: string;
  printedBefore: number;
}) {
  const [showRemaining, setShowRemaining] = useState(true);
  const [showPaidTo, setShowPaidTo] = useState(false);
  const [paidTo, setPaidTo] = useState(initialPaidTo);
  const [printedNow, setPrintedNow] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const isDuplicate = printedBefore + printedNow > 0;

  function print() {
    setError(null);
    start(async () => {
      const result = await saveReceiptCopy({ admissionId: detail.header.id, paymentId: payment.id });
      if (!result.ok) setError(`The copy could not be saved (${result.error}). It will still print.`);
      window.print();
      setPrintedNow((n) => n + 1);
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)] print:block">
      <aside className="space-y-4 print:hidden">
        <div>
          <Link href={`/admissions/${detail.header.id}`} className="text-sm text-neutral-600 underline-offset-2 hover:underline">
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
            <input type="checkbox" className="size-4 accent-[var(--color-brand-600)]" checked={showPaidTo} onChange={() => setShowPaidTo((v) => !v)} />
            Paid to line
          </label>
        </fieldset>
        {showPaidTo ? (
          <div className="space-y-1.5">
            <label htmlFor="receipt-paid-to" className="text-sm font-medium">Name on the Paid to line</label>
            <Input id="receipt-paid-to" maxLength={80} value={paidTo} onChange={(e) => setPaidTo(e.target.value)} />
          </div>
        ) : null}
        {error ? <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">{error}</p> : null}
        <Button onClick={print} disabled={pending} className="w-full">
          {pending ? "Preparing…" : isDuplicate ? "Print another copy" : "Print receipt"}
        </Button>
      </aside>

      <article
        aria-label="Receipt preview"
        className="mx-auto w-full max-w-[148mm] rounded-lg border border-neutral-200 bg-white p-8 text-neutral-900 print:max-w-none print:rounded-none print:border-0 print:p-0"
      >
        <header className="flex flex-col items-center gap-2 border-b-2 border-neutral-900 pb-4 text-center">
          <AiouLogo height={56} />
          <h2 className="text-lg font-semibold">Payment receipt</h2>
          {isDuplicate ? (
            <p className="rounded border border-neutral-900 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide">Duplicate copy</p>
          ) : null}
          <p className="text-sm text-neutral-700">{formatDate(today)}</p>
        </header>
        <dl className="mt-4 space-y-1.5 text-sm">
          <Row label="Receipt no." value={<span className="font-mono">{payment.receiptNo}</span>} />
          <Row label="Student" value={detail.header.studentName} />
          <Row label="Programme" value={detail.header.programmeName} />
          <Row label="Paid on" value={formatDate(payment.paidOn)} />
          <Row label="Method" value={paymentMethodLabel(payment.method)} />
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
