"use client";

import { useEffect, useRef } from "react";

/**
 * Hook that adds scroll-triggered reveal animations to elements with the
 * reveal-on-scroll class. Uses Intersection Observer for performance.
 */
export function useScrollReveal() {
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    // Check if user prefers reduced motion
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("revealed");
            // Optional: unobserve after revealing for one-time animation
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.1, // Trigger when 10% of element is visible
        rootMargin: "0px 0px -50px 0px", // Slight offset for smoother feel
      }
    );

    observerRef.current = observer;

    // Observe all elements with reveal-on-scroll class
    const elements = document.querySelectorAll(".reveal-on-scroll");
    elements.forEach((el) => observer.observe(el));

    return () => {
      observer.disconnect();
    };
  }, []);
}

/**
 * Component that automatically sets up scroll reveal for its children.
 * Wrap sections or groups of content that should animate in on scroll.
 */
export function ScrollReveal({ children, className }: { children: React.ReactNode; className?: string }) {
  useScrollReveal();
  return <div className={className}>{children}</div>;
}
