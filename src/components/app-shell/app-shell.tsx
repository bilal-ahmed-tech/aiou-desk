"use client";

import { ElasticEdge } from "@/components/elastic-edge";
import { NavProgress } from "@/components/nav-progress";
import { Toaster } from "@/components/toaster";
import { OfflineBanner } from "@/components/app-shell/offline-banner";
import { CommandPalette, PaletteTrigger } from "@/components/app-shell/command-palette";
import { DeskSymbol } from "@/components/brand/desk-logo";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { isActivePath } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { NavCollapsedContext } from "@/components/app-shell/nav-link";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export type SidebarState = "expanded" | "rail" | "hidden";

/** Cookie the server layout reads so the sidebar renders in the right state. */
export const SIDEBAR_COOKIE = "aiou:sidebar";

/** One control cycles the sidebar: full → icon rail → hidden → full. */
const NEXT_STATE: Record<SidebarState, { state: SidebarState; label: string }> = {
  expanded: { state: "rail", label: "Collapse sidebar" },
  rail: { state: "hidden", label: "Hide sidebar" },
  hidden: { state: "expanded", label: "Show sidebar" },
};

export interface AppShellProps {
  /** Server-read sidebar state; the cookie keeps SSR and client in sync. */
  initialState: SidebarState;
  /** Lets the loading placeholders show only the parts this person will really see. */
  role: string;
  /** Ready nav items, for the topbar's current-page label. */
  items: readonly { href: string; label: string }[];
  /** Phone-only bottom tab bar, and the compact actions in the top bar. */
  mobileMenu: ReactNode;
  mobileActions: ReactNode;
  /** Desktop topbar contents on the right (theme toggle). */
  actions: ReactNode;
  /** The desktop nav — <AppNav />. */
  nav: ReactNode;
  /** Pinned under the nav inside the sidebar — the account block. */
  sidebarFooter?: ReactNode;
  children: ReactNode;
}

function Brand({ rail = false }: { rail?: boolean }) {
  return (
    <Link
      href="/dashboard"
      aria-label="AIOU Desk — dashboard"
      className={cn(
        "flex items-center rounded-md py-1 text-foreground transition-colors hover:bg-accent",
        rail ? "size-10 justify-center" : "gap-2.5 px-2",
      )}
    >
      <DeskSymbol height={rail ? 22 : 20} />
      {rail ? null : (
        <span className="hidden text-[15px] font-semibold tracking-tight whitespace-nowrap min-[340px]:inline">AIOU Desk</span>
      )}
    </Link>
  );
}

/**
 * The whole app frame. Desktop gets a collapsible sidebar (full ↔ icon rail ↔
 * hidden, persisted in a cookie); below md it is a top bar plus the slide-over
 * drawer passed in as `mobileMenu`. The topbar is sticky with a blurred edge
 * and names the current page.
 */
export function AppShell({
  initialState,
  role,
  items,
  mobileMenu,
  mobileActions,
  actions,
  nav,
  sidebarFooter,
  children,
}: AppShellProps) {
  const [state, setState] = useState<SidebarState>(initialState);
  const pathname = usePathname();
  const rail = state === "rail";
  const next = NEXT_STATE[state];
  const NextIcon = state === "hidden" ? PanelLeftOpen : PanelLeftClose;
  const current = items.find((item) => isActivePath(item.href, pathname));

  // Persist for the next SSR pass; localStorage is not needed — the cookie is
  // readable on the server, so there is no flash of the wrong layout.
  useEffect(() => {
    document.cookie = `${SIDEBAR_COOKIE}=${state}; path=/; max-age=31536000; samesite=lax`;
  }, [state]);

  const cycleSidebar = () => setState((current) => NEXT_STATE[current].state);

  return (
    <TooltipProvider>
      <NavCollapsedContext.Provider value={rail}>
        <div data-role={role} className="group/shell min-h-dvh bg-background text-foreground">
          <ElasticEdge />
          <CommandPalette items={items} />
          <OfflineBanner />
          <Toaster />
        <Suspense fallback={null}>
          <NavProgress />
        </Suspense>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:shadow-card"
          >
            Skip to the content
          </a>

          {/* Phone/tablet top bar */}
          <header className="scroll-shadow sticky top-0 z-40 flex h-14 items-center justify-between gap-2 border-b border-border bg-card px-3 md:hidden print:hidden">
            <div className="flex min-w-0 items-center gap-1">
              <Brand />
            </div>
            <div className="flex items-center gap-1">
              <PaletteTrigger compact />
              {mobileActions}
            </div>
          </header>

          <div className="md:flex md:items-start">
            {state === "hidden" ? null : (
              <aside aria-label="Main menu"
                className={cn(
                  "print:hidden hidden transition-[width] duration-200 ease-out-quint",
                  "md:sticky md:top-0 md:flex md:h-dvh md:w-60 md:shrink-0 md:flex-col md:self-start",
                  "md:border-r md:border-sidebar-border md:bg-sidebar md:text-sidebar-foreground",
                  rail && "md:w-16",
                )}
              >
                <div
                  className={cn(
                    "flex h-14 shrink-0 items-center border-b border-sidebar-border",
                    rail ? "justify-center px-2" : "gap-1 px-2",
                  )}
                >
                  <Brand rail={rail} />
                </div>

                {/* Scrolls only when the items genuinely overflow; overflow-x
                    is pinned so a stray wide child cannot raise a phantom bar. */}
                <div className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-2 py-3">{nav}</div>

                {/* Sits below the scroll area, so it never adds a phantom bar. */}
                {sidebarFooter ? (
                  <div className="shrink-0 border-t border-sidebar-border p-2">
                    {sidebarFooter}
                  </div>
                ) : null}
              </aside>
            )}

            <div className="min-w-0 flex-1">
              {/* Desktop topbar: sidebar control + current page, actions right */}
              <header className="scroll-shadow sticky top-0 z-30 hidden h-14 items-center justify-between gap-3 border-b border-border bg-background/80 px-4 backdrop-blur-md md:flex md:px-6 print:hidden">
                <div className="flex min-w-0 items-center gap-3">
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <button
                          type="button"
                          onClick={cycleSidebar}
                          aria-label={next.label}
                          className="flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 ease-out-quint hover:bg-accent hover:text-foreground"
                        />
                      }
                    >
                      <NextIcon className="size-[18px]" aria-hidden="true" />
                    </TooltipTrigger>
                    <TooltipContent side="bottom">{next.label}</TooltipContent>
                  </Tooltip>
                  <span className="truncate text-sm font-medium text-foreground">
                    {current?.label ?? "AIOU Desk"}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <PaletteTrigger />
                  {actions}
                </div>
              </header>

              <main
                id="main"
                tabIndex={-1}
                className="px-4 pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))] outline-none md:px-8 md:py-8"
              >
                <div className="mx-auto max-w-[1280px]">{children}</div>
              </main>
            </div>
          </div>

          {/* Phone only: the five places used every day, fixed to the bottom. */}
          {mobileMenu}
        </div>
      </NavCollapsedContext.Provider>
    </TooltipProvider>
  );
}
