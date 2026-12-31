"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * The page area of the app frame placeholder. The frame loads before the page does, so this picks the same
 * placeholder the page itself will show (its loading.tsx), and the page area never goes blank or changes shape.
 * The first pattern that matches the address wins; no match shows nothing.
 */
export function RouteSkeleton({ routes }: { routes: { pattern: string; node: ReactNode }[] }) {
  const pathname = usePathname();
  const match = routes.find((route) => new RegExp(route.pattern).test(pathname));
  return match ? <>{match.node}</> : null;
}
