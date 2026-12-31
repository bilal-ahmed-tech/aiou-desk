"use client";

import { useEffect } from "react";

const MAX_PULL = 56; // px the content can be drawn past its edge
const IDLE_MS = 110; // no wheel movement for this long counts as letting go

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
 *
 * The content is never set straight to where the wheel says: the wheel only moves a target, and the content
 * follows it on a spring, frame by frame. That keeps big wheel clicks from jumping, and the way back is a
 * soft spring with a small overshoot instead of a timer-driven snap.
 */
export function ElasticEdge() {
  useEffect(() => {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || calm.matches) return;

    let raw = 0; // how far the wheel has pushed, before resistance
    let dir = 1;
    let target = 0; // where the content is heading, in px
    let pos = 0; // where it is now
    let vel = 0;
    let holding = false; // the wheel is still pushing
    let idle: number | undefined;
    let quietUntil = 0; // the tail of a trackpad swipe is ignored for a moment after letting go
    let frame = 0;
    let last = 0;

    const el = () => document.getElementById("main");

    const step = (now: number) => {
      const node = el();
      if (!node) {
        frame = 0;
        return;
      }
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      // Following the wheel: firm and well damped. Letting go: softer, with one small overshoot.
      const stiffness = holding ? 260 : 150;
      const damping = holding ? 32 : 17;
      const accel = stiffness * (target - pos) - damping * vel;
      vel += accel * dt;
      pos += vel * dt;
      if (!holding && Math.abs(pos) < 0.15 && Math.abs(vel) < 0.8) {
        pos = 0;
        vel = 0;
        node.style.transform = "";
        node.style.willChange = "";
        frame = 0;
        return;
      }
      node.style.transform = `translate3d(0, ${pos.toFixed(2)}px, 0)`;
      frame = requestAnimationFrame(step);
    };

    const run = () => {
      const node = el();
      if (node) node.style.willChange = "transform";
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(step);
      }
    };

    const letGo = () => {
      holding = false;
      raw = 0;
      target = 0;
      quietUntil = performance.now() + 260;
      run();
    };

    const onWheel = (e: WheelEvent) => {
      if (!el() || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (performance.now() < quietUntil) return;
      // A dialog or menu that locks the page owns the wheel.
      if (getComputedStyle(document.body).overflow === "hidden" || getComputedStyle(document.documentElement).overflow === "hidden") return;
      const root = document.scrollingElement ?? document.documentElement;
      const down = e.deltaY > 0;
      const atTop = root.scrollTop <= 0;
      const atBottom = root.scrollTop + root.clientHeight >= root.scrollHeight - 1;
      // Start only when already at the edge and pushing against it; once started, keep going until let go.
      if (!holding && !((atTop && !down) || (atBottom && down))) return;
      if (!holding && innerScrollerTakesIt(e.target, down)) return;

      if (!holding) {
        dir = down ? 1 : -1;
        holding = true;
        raw = 0;
      }
      raw += e.deltaY * 0.6;
      // Pushed back the other way past where it started: let it go.
      if (raw * dir <= 0) {
        window.clearTimeout(idle);
        letGo();
        return;
      }
      // The further it is pulled the harder it resists, and it never passes MAX_PULL.
      target = -dir * MAX_PULL * (1 - Math.exp(-Math.abs(raw) / (MAX_PULL * 3)));
      window.clearTimeout(idle);
      idle = window.setTimeout(letGo, IDLE_MS);
      run();
    };

    window.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.clearTimeout(idle);
      if (frame) cancelAnimationFrame(frame);
      const node = el();
      if (node) {
        node.style.transform = "";
        node.style.willChange = "";
      }
    };
  }, []);

  return null;
}
