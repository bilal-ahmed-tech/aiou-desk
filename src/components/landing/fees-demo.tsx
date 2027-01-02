"use client";

import { DemoFrame } from "@/components/landing/demo-frame";
import { useCycle, useInView } from "@/components/landing/motion";

/** Year 1 entered, then the reminder appears, then year 2 is added. */
export function FeesDemo() {
  const [ref, inView] = useInView<HTMLDivElement>();
  const step = useCycle(3, 2600, inView);

  const rows = [
    { name: "Semester 1, Autumn 2026", fee: "Rs 7,500", show: true },
    { name: "Semester 2, Spring 2027", fee: "Rs 7,500", show: true },
    { name: "Semester 3, Autumn 2027", fee: "Rs 8,000", show: step === 2 },
    { name: "Semester 4, Spring 2028", fee: "Rs 8,000", show: step === 2 },
  ];

  return (
    <div ref={ref}>
      <DemoFrame title="Ayesha Khan, Intermediate" label="A sample admission. Year one fees are entered, the dashboard reminds you that year two is missing, then year two is added.">
        <ul className="divide-y divide-border rounded-md border border-border">
          {rows.map((row) => (
            <li
              key={row.name}
              className={`flex items-center justify-between gap-3 px-3 py-2 text-sm transition-[height,padding,opacity] duration-500 ease-out-quint ${
                row.show ? "opacity-100" : "h-0 overflow-hidden py-0 opacity-0"
              }`}
            >
              <span className="truncate">{row.name}</span>
              <span className="shrink-0 font-mono tabular-nums">{row.fee}</span>
            </li>
          ))}
        </ul>
        <div
          className={`mt-3 rounded-md border px-3 py-2 text-sm transition-colors duration-500 ${
            step === 1
              ? "border-warning-700 bg-warning-50 text-foreground"
              : "border-border bg-muted text-muted-foreground"
          }`}
        >
          {step === 0 ? "Year 1 recorded. Year 2 is not due yet." : null}
          {step === 1 ? "Dashboard: next year's fee not entered." : null}
          {step === 2 ? "Year 2 added. Nothing pending." : null}
        </div>
      </DemoFrame>
    </div>
  );
}
