"use client";

import { useEffect, useRef, useState } from "react";

const NUMBER = /\d[\d,]*(?:\.\d+)?/;

function parts(text: string) {
  const match = NUMBER.exec(text);
  if (!match) return null;
  const raw = match[0];
  const decimals = raw.includes(".") ? raw.length - raw.indexOf(".") - 1 : 0;
  return {
    before: text.slice(0, match.index),
    after: text.slice(match.index + raw.length),
    value: Number(raw.replaceAll(",", "")),
    decimals,
  };
}

/**
 * A figure that counts to its new value when it changes (for example, a different month is picked)
 * instead of jumping. The first time it appears it just shows the number, so there is no flicker. With
 * reduced motion it jumps. Screen readers get the final text at once.
 */
export function CountUp({ value }: { value: string }) {
  const [shown, setShown] = useState(value);
  const previous = useRef(value);

  useEffect(() => {
    const from = parts(previous.current);
    const to = parts(value);
    previous.current = value;
    if (!from || !to || from.value === to.value || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(value);
      return;
    }
    const start = performance.now();
    const duration = 650;
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 4);
      const current = from.value + (to.value - from.value) * eased;
      const text = current.toLocaleString("en-US", { minimumFractionDigits: to.decimals, maximumFractionDigits: to.decimals });
      setShown(t >= 1 ? value : `${to.before}${text}${to.after}`);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <>
      <span aria-hidden="true">{shown}</span>
      <span className="sr-only">{value}</span>
    </>
  );
}
