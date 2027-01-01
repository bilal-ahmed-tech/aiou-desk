"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { startNav } from "@/lib/nav-pending";
import { cn } from "@/lib/utils";
import { Spinner } from "@/components/ui/spinner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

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
        "relative w-full",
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
      <Input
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
        className="h-10 rounded-lg bg-background pr-10 pl-9 text-sm [&::-webkit-search-cancel-button]:hidden"
      />
      <span className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center">
        {pending ? (
          <Spinner className="text-muted-foreground" />
        ) : value === "" ? null : (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Clear search"
            onClick={() => {
              setValue("");
              now("");
            }}
            className="text-muted-foreground"
          >
            <X className="size-4" aria-hidden="true" />
          </Button>
        )}
      </span>
      <span className="sr-only" role="status" aria-live="polite">
        {pending ? "Searching" : ""}
      </span>
    </div>
  );
}
