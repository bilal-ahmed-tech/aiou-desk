"use client";

import { DemoFrame } from "@/components/landing/demo-frame";
import { useCycle, useInView } from "@/components/landing/motion";
import { formatRupees } from "@/lib/format";

const PAYMENTS = [
  { receipt: "R-0412", method: "Cash", amount: 10000 },
  { receipt: "R-0431", method: "Easypaisa", amount: 5000 },
] as const;
const TOTAL = 15000;

function Tile({ label, value, done }: { label: string; value: string; done?: boolean }) {
  return (
    <div className="min-w-0 rounded-md border border-border bg-muted px-3 py-2.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p
        className={`mt-0.5 truncate font-mono text-sm font-medium tabular-nums sm:text-base ${
          done ? "text-success-700 dark:text-success-300" : ""
        }`}
      >
        {value}
      </p>
    </div>
  );
}

export function PaymentsDemo() {
  const [ref, inView] = useInView<HTMLDivElement>();
  const step = useCycle(PAYMENTS.length + 1, 2200, inView);
  const paid = PAYMENTS.slice(0, step).reduce((sum, p) => sum + p.amount, 0);
  const balance = TOTAL - paid;

  return (
    <div ref={ref}>
      <DemoFrame title="Payments" label="A sample admission where two payments are recorded and the balance falls to zero.">
        <div className="grid grid-cols-2 gap-2">
          <Tile label="Paid" value={formatRupees(paid)} />
          <Tile label="Balance" value={formatRupees(balance)} done={balance === 0} />
        </div>
        <ul className="mt-3 min-h-[5.5rem] divide-y divide-border rounded-md border border-border">
          {PAYMENTS.slice(0, step).map((p) => (
            <li key={p.receipt} className="landing-rise flex items-center justify-between gap-3 px-3 py-2 text-sm">
              <span className="min-w-0">
                <span className="font-mono">{p.receipt}</span>
                <span className="ml-2 text-xs text-muted-foreground">{p.method}</span>
              </span>
              <span className="shrink-0 font-mono tabular-nums">{formatRupees(p.amount)}</span>
            </li>
          ))}
          {step === 0 ? <li className="px-3 py-2 text-sm text-muted-foreground">No payments yet.</li> : null}
        </ul>
      </DemoFrame>
    </div>
  );
}
