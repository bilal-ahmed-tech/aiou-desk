"use client";

import { useContext, type ReactNode } from "react";
import { NavCollapsedContext } from "@/components/app-shell/nav-link";

/**
 * A small heading over a menu section. In the icon-only rail there is no room
 * for text, so it becomes a thin rule that still separates the sections.
 */
export function NavSectionTitle({ children }: { children: ReactNode }) {
  const collapsed = useContext(NavCollapsedContext);
  if (collapsed) return <hr aria-hidden="true" className="mx-3 mb-1 border-sidebar-border" />;
  return (
    <p className="px-3 pb-0.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
      {children}
    </p>
  );
}
