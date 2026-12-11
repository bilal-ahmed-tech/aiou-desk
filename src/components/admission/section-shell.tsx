import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The one card every section on the admission page uses: a titled header row
 * with optional actions, then the body. Tables pass `flush` so rows reach the
 * card edges; lists keep the padded body.
 */
export function SectionShell({
  id,
  title,
  actions,
  children,
  flush = false,
  className,
}: {
  /** The heading id the section is labelled by. */
  id: string;
  title: string;
  actions?: ReactNode;
  children: ReactNode;
  /** No body padding — for tables and edge-to-edge lists. */
  flush?: boolean;
  className?: string;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn(
        "overflow-hidden rounded-xl border border-border bg-card shadow-[0_1px_2px_rgb(15_23_42/0.05)]",
        "dark:shadow-[0_1px_2px_rgb(0_0_0/0.4)]",
        className,
      )}
    >
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border px-4 py-3 sm:px-5">
        <h2 id={id} className="text-sm font-semibold tracking-tight text-foreground">
          {title}
        </h2>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </header>
      <div className={flush ? undefined : "px-4 py-3 sm:px-5"}>{children}</div>
    </section>
  );
}
