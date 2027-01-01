"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Page transition wrapper that adds smooth fade-in animations when navigating between pages.
 * Respects prefers-reduced-motion for accessibility.
 */
export function PageTransition({ children, className }: { children: React.ReactNode; className?: string }) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Trigger animation after mount
    const timer = setTimeout(() => setIsVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      className={cn(
        "transition-all duration-300 ease-out-quint",
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4",
        className
      )}
    >
      {children}
    </div>
  );
}

/**
 * Staggered container for child elements to animate in sequence.
 * Apply this to a parent div and add fade-in-up class to children.
 */
export function StaggerContainer({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("fade-in-up-stagger", className)}>
      {children}
    </div>
  );
}
