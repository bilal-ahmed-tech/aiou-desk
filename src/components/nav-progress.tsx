"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { endNav, startNav, useNavPending } from "@/lib/nav-pending";

/** Longest the bar may run if the page never arrives (for example the connection dropped). */
const GIVE_UP_MS = 15000;

/**
 * A thin bar at the top of the screen while a page change is loading. It also marks the link that was
 * clicked (data-pending) so a filter chip can show the new choice at once, before the list arrives.
 */
export function NavProgress() {
  const pending = useNavPending();
  const pathname = usePathname();
  const search = useSearchParams().toString();

  // The new address has arrived: stop.
  useEffect(() => {
    endNav();
    for (const mark of document.querySelectorAll("[data-pending]")) mark.removeAttribute("data-pending");
  }, [pathname, search]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element).closest("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      if ((link.target !== "" && link.target !== "_self") || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      link.setAttribute("data-pending", "true");
      startNav();
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(endNav, GIVE_UP_MS);
    return () => clearTimeout(timer);
  }, [pending]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-x-0 top-0 z-[70] h-0.5 overflow-hidden transition-opacity duration-200 ${
        pending ? "opacity-100 delay-100" : "opacity-0"
      }`}
    >
      <div className="nav-progress-bar h-full w-1/3 rounded-full bg-primary" />
    </div>
  );
}

/** Dims the results while a new list is on its way, so the old one is not mistaken for the answer. */
export function PendingFade({ children }: { children: React.ReactNode }) {
  const pending = useNavPending();
  // New address, new results: the key makes them rise in again instead of just swapping.
  const key = `${usePathname()}?${useSearchParams().toString()}`;
  return (
    <div
      aria-busy={pending}
      className={`transition-opacity duration-200 ${pending ? "opacity-60 delay-100" : "opacity-100"}`}
    >
      <div key={key} className="results-in">
        {children}
      </div>
    </div>
  );
}
