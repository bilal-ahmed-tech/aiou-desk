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
    <div className="rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2.5">
      <p className="text-xs text-neutral-600">{label}</p>
      <p className={`mt-0.5 whitespace-nowrap ${strong ? "text-sm font-semibold sm:text-lg" : "text-sm font-medium sm:text-base"}`}>{children}</p>
    </div>
  );
}

export function HeroDemo() {
  return (
    <DemoFrame title="Dashboard" label="A sample dashboard with totals for all months and a list of students who need attention.">
      <div className="grid grid-cols-3 gap-2">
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
      <p className="mt-4 text-xs font-medium text-neutral-600">Needs attention</p>
      <ul className="mt-2 divide-y divide-neutral-200 rounded-md border border-neutral-200">
        {ATTENTION.map((row) => (
          <li
            key={row.name}
            className="landing-rise flex items-center justify-between gap-3 px-3 py-2"
            style={{ "--d": `${row.delay}ms` } as React.CSSProperties}
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{row.name}</p>
              <p className="truncate text-xs text-neutral-600">{row.detail}</p>
            </div>
            <p className="shrink-0 text-xs text-neutral-700">{row.meta}</p>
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
