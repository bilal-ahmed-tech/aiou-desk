"use client";

import { useEffect, useRef } from "react";

/**
 * The raised "pill" behind the chosen choice of a segmented switch. It slides and stretches to the
 * choice that is current, or to the one just clicked (`data-pending`) before the page has arrived, with a
 * little springy overshoot. Put it first inside the switch, which must be `relative` and have class `chips`.
 * Without scripts, or with reduced motion, the chosen choice simply gets the pill (no sliding).
 */
export function SlideIndicator({ variant = "pill" }: { variant?: "pill" | "underline" }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const pill = ref.current;
    const strip = pill?.parentElement;
    if (!pill || !strip) return;
    let first = true;

    const place = () => {
      const target =
        strip.querySelector<HTMLElement>('[data-pending="true"]') ??
        strip.querySelector<HTMLElement>('[aria-current="page"]');
      if (!target) {
        pill.style.opacity = "0";
        return;
      }
      pill.style.opacity = "1";
      pill.style.width = `${target.offsetWidth}px`;
      if (variant === "underline") {
        pill.style.transform = `translate(${target.offsetLeft}px, ${target.offsetTop + target.offsetHeight - 2}px)`;
      } else {
        pill.style.height = `${target.offsetHeight}px`;
        pill.style.transform = `translate(${target.offsetLeft}px, ${target.offsetTop}px)`;
      }
      if (first) {
        // Put it in place without a slide the first time.
        first = false;
        pill.style.transition = "none";
        void pill.offsetWidth;
        pill.style.transition = "";
      }
    };

    place();
    const mutations = new MutationObserver(place);
    mutations.observe(strip, { attributes: true, subtree: true, attributeFilter: ["data-pending", "aria-current"] });
    const sizes = new ResizeObserver(place);
    sizes.observe(strip);
    return () => {
      mutations.disconnect();
      sizes.disconnect();
    };
  }, [variant]);

  return <span ref={ref} aria-hidden="true" className={variant === "underline" ? "chips-pill chips-underline" : "chips-pill"} />;
}
