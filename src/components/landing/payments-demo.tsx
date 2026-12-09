"use client";

import { DemoFrame } from "@/components/landing/demo-frame";
import { useCycle, useInView } from "@/components/landing/motion";
import { formatRupees } from "@/lib/format";

const PAYMENTS = [
  { receipt: "R-0412", method: "Cash", amount: 10000 },
  { receipt: "R-0431", method: "Easypaisa", amount: 5000 },
] as const;
const TOTAL = 15000;

export function PaymentsDemo() {
  const [ref, inView] = useInView<HTMLDivElement>();
  const step = useCycle(PAYMENTS.length + 1, 2200, inView);
  const paid = PAYMENTS.slice(0, step).reduce((sum, p) => sum + p.amount, 0);
  const balance = TOTAL - paid;

  return (
    <div ref={ref}>
      <DemoFrame title="Payments" label="A sample admission where two payments are recorded and the balance falls to zero.">
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2.5">
            <p className="text-xs text-neutral-600">Paid</p>
            <p className="mt-0.5 font-mono text-base font-medium tabular-nums">{formatRupees(paid)}</p>
          </div>
          <div className="rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2.5">
            <p className="text-xs text-neutral-600">Balance</p>
            <p className={`mt-0.5 font-mono text-base font-medium tabular-nums ${balance === 0 ? "text-success-700 dark:text-success-300" : ""}`}>
              {formatRupees(balance)}
            </p>
          </div>
        </div>
        <ul className="mt-3 min-h-[5.5rem] divide-y divide-neutral-200 rounded-md border border-neutral-200">
          {PAYMENTS.slice(0, step).map((p) => (
            <li key={p.receipt} className="landing-rise flex items-center justify-between gap-3 px-3 py-2 text-sm">
              <span>
                <span className="font-mono">{p.receipt}</span>
                <span className="ml-2 text-xs text-neutral-600">{p.method}</span>
              </span>
              <span className="font-mono tabular-nums">{formatRupees(p.amount)}</span>
            </li>
          ))}
          {step === 0 ? <li className="px-3 py-2 text-sm text-neutral-600">No payments yet.</li> : null}
        </ul>
      </DemoFrame>
    </div>
  );
}
