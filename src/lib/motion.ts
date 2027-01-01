/**
 * Motion design tokens for consistent, smooth animations across the app.
 * All timings and easing curves are based on UX research for 60fps performance.
 */

export const motion = {
  /** Animation durations in milliseconds */
  duration: {
    /** Micro-interactions: hover, press, ripple - 100-200ms */
    instant: 100,
    fast: 150,
    /** UI transitions: menu open, tab switch - 200-300ms */
    normal: 200,
    medium: 250,
    /** Page/large layout transitions - 300-500ms */
    slow: 300,
    slower: 400,
    /** Complex animations */
    complex: 500,
  },

  /** Easing functions for natural-feeling motion */
  easing: {
    /** Things coming in - fast start, slow end */
    out: "cubic-bezier(0, 0, 0.2, 1)",
    /** Things going away - slow start, fast end */
    in: "cubic-bezier(0.4, 0, 1, 1)",
    /** Bidirectional moves - slow both ends, fast middle */
    inOut: "cubic-bezier(0.4, 0, 0.2, 1)",
    /** Spring-like bounce for playful elements */
    spring: "cubic-bezier(0.175, 0.885, 0.32, 1.275)",
    /** Sharp, snappy transitions */
    sharp: "cubic-bezier(0.4, 0, 0.6, 1)",
  },

  /** Stagger delays for sequential animations */
  stagger: {
    fast: 50,
    normal: 100,
    slow: 150,
  },

  /** Properties that are safe to animate (GPU-accelerated) */
  safeProperties: ["transform", "opacity"] as const,

  /** Properties to avoid (cause layout thrash) */
  expensiveProperties: [
    "width",
    "height",
    "top",
    "left",
    "right",
    "bottom",
    "margin",
    "padding",
    "font-size",
    "box-shadow",
    "filter",
    "background-color",
  ] as const,
};

/** Check if user prefers reduced motion */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Get animation duration, respecting reduced motion preference */
export function getDuration(ms: number): number {
  return prefersReducedMotion() ? 0 : ms;
}

/** Get animation class, respecting reduced motion preference */
export function getMotionClass(baseClass: string): string {
  return prefersReducedMotion() ? `${baseClass} motion-safe` : baseClass;
}
