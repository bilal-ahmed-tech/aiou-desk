"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { formatRupees } from "@/lib/format";
import type { TrendMonth } from "@/lib/trend";
import { Block } from "@/components/skeletons";

const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// The frame below is h-64 whether the bars have loaded or not, so the page does not move when they arrive.
const MoneyChartCanvas = dynamic(() => import("./money-chart-canvas"), {
  ssr: false,
  loading: () => <Block className="h-full w-full" />,
});

/** Collected money and commission for each month. The table under it is the same data for screen readers. */
export function MoneyChart({ months, year }: { months: TrendMonth[]; year: number }) {
  const frame = useRef<HTMLDivElement>(null);
  // The chart library is the biggest script, so it is fetched only when the chart is about to be scrolled into view.
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = frame.current;
    if (!el || near || typeof IntersectionObserver === "undefined") return;
    const watcher = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setNear(true);
      },
      { rootMargin: "300px" },
    );
    watcher.observe(el);
    return () => watcher.disconnect();
  }, [near]);
  const data = months.map((m) => ({ ...m, label: SHORT[Number(m.key.slice(5)) - 1] ?? "" }));
  return (
    <div className="min-w-0">
      <div ref={frame} className="h-64 w-full min-w-0 overflow-hidden" aria-hidden="true">
        {near ? <MoneyChartCanvas data={data} /> : <Block className="h-full w-full" />}
      </div>
      <div className="sr-only">
        <table>
          <caption>Money collected and commission earned by month, {year}</caption>
          <thead>
            <tr>
              <th scope="col">Month</th>
              <th scope="col">Collected</th>
              <th scope="col">Commission</th>
            </tr>
          </thead>
          <tbody>
            {data.map((m) => (
              <tr key={m.key}>
                <th scope="row">{m.label}</th>
                <td>{formatRupees(m.collected)}</td>
                <td>{formatRupees(m.commission)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
