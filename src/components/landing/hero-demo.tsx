"use client";

import { CountUp } from "@/components/landing/count-up";
import { DemoFrame } from "@/components/landing/demo-frame";
import { StatusBadge } from "@/components/status-badge";

const ATTENTION = [
  { name: "Ayesha Khan", detail: "Matric, Autumn 2026", meta: "Next year's fee not entered", delay: 300 },
  { name: "Bilal Ahmed", detail: "FA, Spring 2026", meta: "Balance of Rs 6,500", delay: 600 },
  { name: "Sana Malik", detail: "BA, Autumn 2026", meta: "AIOU objection, 4 days", delay: 900 },
] as const;

function Tile({ label, children, strong }: { label: string; children: React.ReactNode; strong?: boolean }) {
  return (
    <div className="min-w-0 rounded-md border border-border bg-muted px-2 py-2 sm:px-3 sm:py-2.5">
      <p className="truncate text-[10px] text-muted-foreground sm:text-xs">{label}</p>
      <p
        className={`mt-0.5 whitespace-nowrap tabular-nums ${
          strong
            ? "text-xs font-semibold sm:text-sm lg:text-base"
            : "text-xs font-medium sm:text-sm"
        }`}
      >
        {children}
      </p>
    </div>
  );
}

export function HeroDemo() {
  return (
    <DemoFrame title="Dashboard" label="A sample dashboard with totals for all months and a list of students who need attention.">
      <div className="grid grid-cols-1 gap-1.5 min-[400px]:grid-cols-3 sm:gap-2">
        <Tile label="Collected">
          <CountUp to={482000} />
        </Tile>
        <Tile label="Still to collect">
          <CountUp to={96500} />
        </Tile>
        <Tile label="Net" strong>
          <CountUp to={141200} />
        </Tile>
      </div>
      <p className="mt-4 text-xs font-medium text-muted-foreground">Needs attention</p>
      <ul className="mt-2 divide-y divide-border rounded-md border border-border">
        {ATTENTION.map((row) => (
          <li
            key={row.name}
            className="landing-rise flex flex-col gap-0.5 px-3 py-2 min-[420px]:flex-row min-[420px]:items-center min-[420px]:justify-between min-[420px]:gap-3"
            style={{ "--d": `${row.delay}ms` } as React.CSSProperties}
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{row.name}</p>
              <p className="truncate text-xs text-muted-foreground">{row.detail}</p>
            </div>
            <p className="text-xs text-muted-foreground min-[420px]:shrink-0">{row.meta}</p>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <StatusBadge status="in_process" />
        <StatusBadge status="objection" />
        <StatusBadge status="confirmed" />
      </div>
    </DemoFrame>
  );
}
