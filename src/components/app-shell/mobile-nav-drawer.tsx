"use client";

import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { NavLink } from "@/components/app-shell/nav-link";
import { cn } from "cn";

/**
 * The phone menu: a button that opens a slide-over panel with the same links
 * the sidebar shows from md up. Closes on a link tap, Escape or a tap on the
 * backdrop.
 */
export function MobileNavDrawer({
  items,
}: {
  items: readonly { href: string; label: string }[];
}) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.querySelector<HTMLElement>("button")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="mobile-nav"
        aria-label="Open menu"
        className={cn(
          "flex size-11 items-center justify-center rounded-md text-muted-foreground",
          "transition-colors duration-150 ease-out hover:bg-accent hover:text-foreground",
          "md:hidden",
        )}
      >
        <Menu className="size-5" aria-hidden="true" />
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={close}
            className="absolute inset-0 animate-in bg-black/40 fade-in duration-150"
          />
          <div
            ref={panelRef}
            id="mobile-nav"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] animate-in flex-col border-r border-border bg-sidebar text-sidebar-foreground shadow-dropdown slide-in-from-left-4 fade-in duration-200"
          >
            <div className="flex h-14 items-center justify-between border-b border-sidebar-border px-2">
              <span className="px-2 text-sm font-semibold tracking-tight">Menu</span>
              <button
                type="button"
                onClick={close}
                aria-label="Close menu"
                className="flex size-11 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 ease-out hover:bg-accent hover:text-foreground"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            {/* Tapping a link navigates, so the panel closes with it. */}
            <nav
              aria-label="Main"
              className="flex-1 overflow-y-auto px-3 py-3"
              onClick={(event) => {
                if ((event.target as HTMLElement).closest("a") !== null) close();
              }}
            >
              <div className="flex flex-col gap-1">
                {items.map((item) => (
                  <NavLink key={item.href} href={item.href} label={item.label} />
                ))}
              </div>
            </nav>
          </div>
        </div>
      ) : null}
    </>
  );
}
