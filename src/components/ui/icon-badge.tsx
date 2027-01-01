import type { LucideIcon } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const iconBadgeVariants = cva("flex size-11 shrink-0 items-center justify-center", {
  variants: {
    tone: {
      muted: "rounded-lg bg-muted text-muted-foreground",
      warning: "rounded-lg bg-warning-50 text-warning-700 dark:text-warning-300",
      danger: "rounded-lg bg-danger-50 text-danger-700 dark:text-danger-300",
      success: "rounded-lg bg-success-50 text-success-700 dark:text-success-300",
      /** A filled round tick for a finished task. */
      done: "rounded-full bg-success-700 text-white",
    },
  },
  defaultVariants: { tone: "muted" },
});

/** The square icon tile at the top of an empty page, an error page or a finished task. */
export function IconBadge({
  icon: Icon,
  tone,
  className,
}: { icon: LucideIcon; className?: string } & VariantProps<typeof iconBadgeVariants>) {
  return (
    <span className={cn(iconBadgeVariants({ tone }), className)}>
      <Icon aria-hidden="true" className="size-5" />
    </span>
  );
}
