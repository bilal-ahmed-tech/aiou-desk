import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { IconBadge } from "@/components/ui/icon-badge";

const BOX = "rounded-xl border border-dashed border-neutral-300 bg-card";

/**
 * The one empty-state look, a dashed box, in three sizes:
 * - stacked (default): an icon, a short title, a sentence of help and an optional call to action, for a whole page.
 * - note: one quiet line of text, for a small list inside a page.
 * - bar: one line of text with a button beside it, for a section that can be filled in right there.
 */
export function EmptyState({
  layout = "stacked",
  icon: Icon,
  title,
  children,
  action,
  className,
}: {
  layout?: "stacked" | "note" | "bar";
  icon?: LucideIcon;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  if (layout === "note") {
    return (
      <p className={cn(BOX, "px-4 py-8 text-center text-sm text-muted-foreground", className)}>
        {title}
        {children ? <> {children}</> : null}
      </p>
    );
  }
  if (layout === "bar") {
    return (
      <div className={cn(BOX, "flex flex-wrap items-center justify-between gap-3 px-4 py-3", className)}>
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          {Icon ? <Icon aria-hidden="true" className="size-4 shrink-0" /> : null}
          <span>
            {title}
            {children ? <> {children}</> : null}
          </span>
        </p>
        {action}
      </div>
    );
  }
  return (
    <div className={cn(BOX, "flex flex-col items-center gap-4 px-6 py-12 text-center", className)}>
      {Icon ? (
        <IconBadge icon={Icon} />
      ) : null}
      <div className="space-y-1">
        <p className="text-sm font-medium text-foreground">{title}</p>
        {children ? <div className="text-sm text-muted-foreground">{children}</div> : null}
      </div>
      {action}
    </div>
  );
}
