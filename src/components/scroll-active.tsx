"use client";

import { useEffect, useRef } from "react";

/**
 * Put inside a strip that scrolls sideways (the strip needs `relative`). On load it scrolls the strip, and
 * only the strip, and only as far as needed so the chosen item is fully in view. It draws nothing.
 */
export function ScrollActiveIntoView() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const strip = ref.current?.parentElement;
    const active = strip?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!strip || !active) return;
    const margin = 12;
    const left = active.offsetLeft;
    const right = left + active.offsetWidth;
    if (left < strip.scrollLeft + margin) strip.scrollLeft = Math.max(0, left - margin);
    else if (right > strip.scrollLeft + strip.clientWidth - margin) strip.scrollLeft = right - strip.clientWidth + margin;
  }, []);

  return <span ref={ref} hidden />;
}
