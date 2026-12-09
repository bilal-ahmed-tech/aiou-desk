"use client";

import { useEffect, useState } from "react";
import { formatRupees } from "@/lib/format";
import { useInView, useReducedMotion } from "@/components/landing/motion";

/** A money figure that counts up once, the first time it is on the screen. */
export function CountUp({ to, ms = 1200 }: { to: number; ms?: number }) {
  const reduced = useReducedMotion();
  const [ref, inView] = useInView<HTMLSpanElement>();
  const [value, setValue] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!inView || done || reduced) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      setValue(Math.round(to * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
      else setDone(true);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, done, reduced, to, ms]);

  return (
    <span ref={ref} className="font-mono tabular-nums">
      {formatRupees(reduced || done ? to : value)}
    </span>
  );
}
