"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Ellipsis, KeyRound, X } from "lucide-react";
import { NAV_ICONS } from "@/components/app-shell/nav-link";
import { NAV_GROUPS, isActivePath, type NavGroupId } from "@/lib/nav";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; group: NavGroupId };

/** The places used every day, in tab order. The centre one is the main action. */
const TABS: readonly { href: string; label: string }[] = [
  { href: "/dashboard", label: "Home" },
  { href: "/students", label: "Students" },
  { href: "/enrolments/new", label: "New" },
  { href: "/payments", label: "Payments" },
];

const TAB_HREFS = new Set(TABS.map((tab) => tab.href));

/**
 * The phone menu. Four fixed places and a "More" button that opens a sheet
 * with everything else, so no page is ever more than two taps away and the
 * current place is always visible. Hidden from md up, where the sidebar takes over.
 */
export function BottomTabBar({ items }: { items: readonly Item[] }) {
  const pathname = usePathname();
  // The sheet belongs to the page it was opened on, so going to another page closes it.
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;
  const setOpen = (next: boolean) => setOpenPath(next ? pathname : null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const moreButtonRef = useRef<HTMLButtonElement>(null);

  const allowed = new Set(items.map((item) => item.href));
  const tabs = TABS.filter((tab) => allowed.has(tab.href));
  const more = items.filter((item) => !TAB_HREFS.has(item.href));
  const moreGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: more.filter((item) => item.group === group.id),
  })).filter((group) => group.items.length > 0);
  const moreActive = more.some((item) => isActivePath(item.href, pathname));

  useEffect(() => {
    if (!open) return;
    const trigger = moreButtonRef.current;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenPath(null);
        return;
      }
      // Keep Tab inside the sheet, so focus never lands on the page behind it.
      if (event.key !== "Tab") return;
      const focusable = sheetRef.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
      if (focusable === undefined || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (first === undefined || last === undefined) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    sheetRef.current?.querySelector<HTMLElement>("a, button")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
      // Put focus back on the button that opened the sheet.
      trigger?.focus();
    };
  }, [open]);

  return (
    <>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
      >
        <ul className="mx-auto flex max-w-lg items-stretch justify-around px-1">
          {tabs.map((tab) => {
            const Icon = NAV_ICONS[tab.href];
            const active = isActivePath(tab.href, pathname);
            const primary = tab.href === "/enrolments/new";
            return (
              <li key={tab.href} className="flex-1">
                <Link
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors duration-150 ease-out-quint",
                    active ? "text-brand-700 dark:text-brand-200" : "text-muted-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "flex items-center justify-center rounded-full transition-colors duration-150 ease-out-quint",
                      primary
                        ? "size-9 bg-primary text-primary-foreground"
                        : cn("h-7 w-12", active && "bg-brand-50 dark:bg-brand-500/10"),
                    )}
                  >
                    {Icon ? <Icon className="size-5" aria-hidden="true" /> : null}
                  </span>
                  {tab.label}
                </Link>
              </li>
            );
          })}
          {more.length > 0 ? (
            <li className="flex-1">
              <button
                ref={moreButtonRef}
                type="button"
                onClick={() => setOpen(true)}
                aria-expanded={open}
                aria-controls="more-sheet"
                className={cn(
                  "flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors duration-150 ease-out-quint",
                  moreActive ? "text-brand-700 dark:text-brand-200" : "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-12 items-center justify-center rounded-full",
                    moreActive && "bg-brand-50 dark:bg-brand-500/10",
                  )}
                >
                  <Ellipsis className="size-5" aria-hidden="true" />
                </span>
                More
              </button>
            </li>
          ) : null}
        </ul>
      </nav>

      {open ? (
        <div className="fixed inset-0 z-50 md:hidden print:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 animate-in bg-black/40 fade-in duration-150"
          />
          <div
            ref={sheetRef}
            id="more-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="More"
            className="absolute inset-x-0 bottom-0 max-h-[80dvh] animate-in overflow-y-auto overscroll-contain rounded-t-2xl border-t border-border bg-card pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-dropdown slide-in-from-bottom-4 fade-in duration-300 ease-spring"
          >
            <div className="flex items-center justify-between px-4 pt-4 pb-2">
              <h2 className="text-sm font-semibold">More</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="flex size-11 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            {moreGroups.map((group) => (
              <section key={group.id} aria-label={group.label} className="px-4 pb-2">
                <h3 className="pt-2 pb-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                  {group.label}
                </h3>
                <ul className="grid grid-cols-1 gap-2">
                  {group.items.map((item) => {
                    const Icon = NAV_ICONS[item.href];
                    const active = isActivePath(item.href, pathname);
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setOpen(false)}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "flex min-h-12 items-center gap-3 rounded-lg border px-3 text-sm font-medium whitespace-nowrap transition-colors duration-150 ease-out-quint",
                            active
                              ? "border-brand-200 bg-brand-50 text-brand-700 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-200"
                              : "border-border bg-background text-foreground hover:bg-accent",
                          )}
                        >
                          {Icon ? <Icon className="size-5 shrink-0" aria-hidden="true" /> : null}
                          <span className="min-w-0 flex-1 truncate">{item.label}</span>
                          <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
            <section aria-label="Account" className="px-4 pb-2">
              <h3 className="pt-2 pb-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                Account
              </h3>
              <Link
                href="/change-password"
                onClick={() => setOpen(false)}
                className="flex min-h-12 items-center gap-3 rounded-lg border border-border bg-background px-3 text-sm font-medium whitespace-nowrap text-foreground transition-colors duration-150 ease-out-quint hover:bg-accent"
              >
                <KeyRound className="size-5 shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">Change password</span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </Link>
            </section>
          </div>
        </div>
      ) : null}
    </>
  );
}
