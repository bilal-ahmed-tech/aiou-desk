"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";
import { startNav } from "@/lib/nav-pending";
import { cn } from "@/lib/utils";

/**
 * A search box that updates the list while you type. It waits a moment after the last key,
 * puts the text in the address (?q=…, so a refresh or a shared link keeps it), and goes back
 * to the first page. Other filters in the address are kept. Enter and the clear button work
 * straight away.
 */
export function LiveSearch({
  label,
  placeholder,
  param = "q",
  initial,
  delayMs = 300,
  className,
}: {
  label: string;
  placeholder: string;
  param?: string;
  /** The value the page was rendered with. */
  initial: string;
  delayMs?: number;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(initial);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSent = useRef(initial);

  const go = (next: string) => {
    const trimmed = next.trim();
    if (trimmed === lastSent.current) return;
    lastSent.current = trimmed;
    const params = new URLSearchParams(searchParams.toString());
    if (trimmed === "") params.delete(param);
    else params.set(param, trimmed);
    params.delete("page");
    const query = params.toString();
    startNav();
    startTransition(() => {
      router.replace(query === "" ? pathname : `${pathname}?${query}`, { scroll: false });
    });
  };

  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    [],
  );

  const change = (next: string) => {
    setValue(next);
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = setTimeout(() => go(next), delayMs);
  };

  const now = (next: string) => {
    if (timer.current !== null) clearTimeout(timer.current);
    go(next);
  };

  return (
    <div
      role="search"
      className={cn(
        "relative max-w-lg transition-[max-width] duration-500 ease-spring sm:max-w-xs sm:focus-within:max-w-lg sm:has-[input:not(:placeholder-shown)]:max-w-lg",
        className,
      )}
    >
      <label htmlFor={`live-search-${param}`} className="sr-only">
        {label}
      </label>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <input
        id={`live-search-${param}`}
        type="search"
        value={value}
        maxLength={60}
        autoComplete="off"
        placeholder={placeholder}
        onChange={(event) => change(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            now(value);
          }
        }}
        className="h-10 w-full rounded-lg border border-input bg-background pr-10 pl-9 text-sm transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 [&::-webkit-search-cancel-button]:hidden"
      />
      <span className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center">
        {pending ? (
          <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden="true" />
        ) : value === "" ? null : (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setValue("");
              now("");
            }}
            className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </span>
      <span className="sr-only" role="status" aria-live="polite">
        {pending ? "Searching" : ""}
      </span>
    </div>
  );
}
