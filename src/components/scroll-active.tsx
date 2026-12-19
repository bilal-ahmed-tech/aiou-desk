"use client";

import { useEffect, useRef } from "react";

/**
 * Put inside a strip that scrolls sideways (the strip needs `relative`). On load it scrolls the strip, and
 * only the strip, so the chosen item is in view. It draws nothing.
 */
export function ScrollActiveIntoView() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const strip = ref.current?.parentElement;
    const active = strip?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!strip || !active) return;
    strip.scrollLeft = Math.max(0, active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2);
  }, []);

  return <span ref={ref} hidden />;
}
