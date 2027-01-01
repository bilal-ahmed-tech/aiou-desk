import type { ReactNode } from "react";
import { BackLink } from "@/components/back-link";
import { cn } from "@/lib/utils";

/**
 * The title block at the top of a page: an optional back link, the title, a line of help or a count, and the
 * page's buttons on the right. Every page and every loading placeholder uses it, so titles never differ in size
 * or spacing. `live` is for a count that changes with the filters: it keeps one line of height and is announced.
 */
export function PageHeader({
  title,
  description,
  actions,
  back,
  align = "end",
  wide = false,
  live = false,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
  align?: "start" | "end";
  /** Let the help line run to a comfortable reading width and wrap instead of one short column. */
  wide?: boolean;
  live?: boolean;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "flex flex-wrap justify-between gap-x-6 gap-y-3",
        align === "end" ? "items-end" : "items-start",
        className,
      )}
    >
      <div className="min-w-0 flex-1 basis-60">
        {back ? <BackLink href={back.href}>{back.label}</BackLink> : null}
        <h1 className={cn("text-xl font-semibold tracking-tight", back && "mt-2")}>{title}</h1>
        {description ? (
          <p
            className={cn("mt-1 text-sm text-muted-foreground", wide && "max-w-xl", live && "min-h-5 truncate")}
            aria-live={live ? "polite" : undefined}
          >
            {description}
          </p>
        ) : null}
      </div>
      {actions}
    </header>
  );
}
