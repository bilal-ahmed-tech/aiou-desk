"use client";

import { useEffect } from "react";

const MAX_PULL = 56; // px the content can be drawn past its edge
const IDLE_MS = 90; // no wheel movement for this long counts as letting go

/** True when something between the pointer and the page can still scroll up or down by itself. */
function innerScrollerTakesIt(target: EventTarget | null, down: boolean): boolean {
  for (let el = target instanceof Element ? target : null; el && el !== document.body; el = el.parentElement) {
    const overflowY = getComputedStyle(el).overflowY;
    if ((overflowY === "auto" || overflowY === "scroll") && el.scrollHeight > el.clientHeight) {
      const atEdge = down ? el.scrollTop + el.clientHeight >= el.scrollHeight - 1 : el.scrollTop <= 0;
      if (!atEdge) return true;
    }
  }
  return false;
}

/**
 * Scrolling past the top or bottom of a page pulls the content a little way with the wheel or trackpad and lets
 * it spring back, the way phones do. Phones and tablets already do this themselves, so it only runs with a
 * mouse or trackpad, and not at all when the person asked for less motion. It draws nothing of its own.
 */
export function ElasticEdge() {
  useEffect(() => {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || calm.matches) return;

    let pull = 0;
    let dir = 1;
    let idle: number | undefined;
    let settle: number | undefined;

    const target = () => document.getElementById("main");

    const release = () => {
      const el = target();
      pull = 0;
      if (!el) return;
      el.classList.add("elastic-release");
      el.style.transform = "";
      window.clearTimeout(settle);
      settle = window.setTimeout(() => el.classList.remove("elastic-release"), 600);
    };

    const onWheel = (e: WheelEvent) => {
      const el = target();
      if (!el || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      // A dialog or menu that locks the page owns the wheel.
      if (getComputedStyle(document.body).overflow === "hidden" || getComputedStyle(document.documentElement).overflow === "hidden") return;
      const root = document.scrollingElement ?? document.documentElement;
      const down = e.deltaY > 0;
      const atTop = root.scrollTop <= 0;
      const atBottom = root.scrollTop + root.clientHeight >= root.scrollHeight - 1;
      const pulling = pull !== 0;
      // Start only when already at the edge and pushing against it; once started, keep going until let go.
      if (!pulling && !((atTop && !down) || (atBottom && down))) return;
      if (!pulling && innerScrollerTakesIt(e.target, down)) return;

      if (!pulling) dir = down ? 1 : -1;
      window.clearTimeout(settle);
      el.classList.remove("elastic-release");
      pull += e.deltaY;
      // Pushed back the other way past where it started: let it go.
      if (pull * dir <= 0) {
        window.clearTimeout(idle);
        release();
        return;
      }
      // The further it is pulled the harder it resists, and it never passes MAX_PULL.
      const stretch = MAX_PULL * (1 - Math.exp(-Math.abs(pull) / (MAX_PULL * 3)));
      el.style.transform = `translate3d(0, ${(-dir * stretch).toFixed(1)}px, 0)`;
      window.clearTimeout(idle);
      idle = window.setTimeout(release, IDLE_MS);
    };

    window.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.clearTimeout(idle);
      window.clearTimeout(settle);
      const el = target();
      if (el) {
        el.style.transform = "";
        el.classList.remove("elastic-release");
      }
    };
  }, []);

  return null;
}
