"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { dismissToast, getToasts, subscribeToasts, type ToastItem, type ToastKind } from "@/lib/toast";
import { cn } from "@/lib/utils";

const AUTO_CLOSE_MS = 5000;
const NO_TOASTS: ToastItem[] = [];

const KIND: Record<ToastKind, { icon: typeof Info; tone: string }> = {
  success: { icon: CircleCheck, tone: "text-success-700 dark:text-success-300" },
  error: { icon: CircleAlert, tone: "text-danger-700 dark:text-danger-300" },
  info: { icon: Info, tone: "text-brand-700 dark:text-brand-200" },
};

function ToastCard({ item }: { item: ToastItem }) {
  const { icon: Icon, tone } = KIND[item.kind];
  const timer = useRef<number | undefined>(undefined);

  // Success and info close by themselves after a few seconds, and wait while the pointer or focus is on them.
  const start = () => {
    if (item.kind === "error") return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => dismissToast(item.id), AUTO_CLOSE_MS);
  };
  const pause = () => window.clearTimeout(timer.current);

  useEffect(() => {
    start();
    return pause;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <li
      role={item.kind === "error" ? "alert" : "status"}
      onPointerEnter={pause}
      onPointerLeave={start}
      onFocus={pause}
      onBlur={start}
      className="pointer-events-auto flex animate-in items-start gap-3 rounded-lg border border-border bg-card py-3 pr-2 pl-3.5 text-sm shadow-dropdown fade-in slide-in-from-bottom-3 duration-300 ease-spring motion-reduce:animate-none"
    >
      <Icon aria-hidden="true" className={cn("mt-0.5 size-4 shrink-0", item.kind === "success" && "pop-in", tone)} />
      <p className="min-w-0 flex-1 py-0.5 break-words">{item.message}</p>
      {item.action ? (
        <button
          type="button"
          onClick={() => {
            item.action?.onClick();
            dismissToast(item.id);
          }}
          className="flex h-8 shrink-0 items-center rounded-md px-2 text-sm font-medium text-brand-700 transition-colors duration-150 ease-out-quint hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none dark:text-brand-200"
        >
          {item.action.label}
        </button>
      ) : null}
      <button
        type="button"
        onClick={() => dismissToast(item.id)}
        aria-label="Close message"
        className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 ease-out-quint hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </li>
  );
}

/**
 * Shows the messages from `toast.*`. On a phone they sit just above the bottom menu; on a wide screen they stack
 * in the bottom right corner. Never more than three at once.
 */
export function Toaster() {
  const items = useSyncExternalStore(subscribeToasts, getToasts, () => NO_TOASTS);
  return (
    <section
      aria-label="Messages"
      className="pointer-events-none fixed inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-[60] mx-auto max-w-sm md:inset-x-auto md:right-4 md:bottom-4 md:mx-0 print:hidden"
    >
      <ol className="flex flex-col gap-2">
        {items.map((item) => (
          <ToastCard key={item.id} item={item} />
        ))}
      </ol>
    </section>
  );
}
