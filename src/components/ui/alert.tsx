import { CircleCheck, CircleX, Info, TriangleAlert, type LucideIcon } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "@/lib/utils";

const alertVariants = cva("flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm", {
  variants: {
    variant: {
      danger: "border-danger-200 bg-danger-50 text-danger-700 dark:text-danger-300",
      warning: "border-warning-300/60 bg-warning-50 text-warning-800 dark:border-warning-300/30 dark:bg-warning-300/10 dark:text-warning-300",
      success: "border-success-300/60 bg-success-50 text-success-700 dark:text-success-300",
      info: "border-border bg-muted/50 text-foreground",
    },
  },
  defaultVariants: { variant: "info" },
});

const ICONS: Record<NonNullable<VariantProps<typeof alertVariants>["variant"]>, LucideIcon> = {
  danger: TriangleAlert,
  warning: TriangleAlert,
  success: CircleCheck,
  info: Info,
};

/**
 * The one callout box: a short message that needs attention (danger, warning), confirms something (success) or
 * just informs (info). Danger and warning are announced right away; success and info politely.
 * Pass `icon={false}` for a plain box, or `icon={SomeIcon}` for another symbol.
 */
export function Alert({
  variant = "info",
  icon = true,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof alertVariants> & { icon?: boolean | LucideIcon }) {
  const Icon = icon === false ? null : icon === true ? ICONS[variant ?? "info"] : icon;
  const urgent = variant === "danger" || variant === "warning";
  return (
    <div data-slot="alert" role={urgent ? "alert" : "status"} className={cn(alertVariants({ variant }), className)} {...props}>
      {Icon ? <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> : null}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/**
 * A short error line under a field, a button or a dialog body. It is announced right away.
 * For a boxed message use Alert instead.
 */
export function InlineError({
  as: Tag = "p",
  size = "sm",
  className,
  ...props
}: React.ComponentProps<"p"> & { as?: "p" | "span"; size?: "xs" | "sm" }) {
  const Component = Tag as React.ElementType;
  return (
    <Component
      role="alert"
      className={cn(size === "xs" ? "text-xs" : "text-sm", "text-danger-700 dark:text-danger-300", className)}
      {...props}
    />
  );
}

/**
 * The one-line result of a save, shown beside its button: a tick and green text when it worked, a cross and red
 * text when it did not. Use InlineError for an error with no success state.
 */
export function InlineStatus({
  ok,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"p">, "role"> & { ok: boolean }) {
  const Icon = ok ? CircleCheck : CircleX;
  return (
    <p
      role={ok ? "status" : "alert"}
      className={cn(
        "flex items-center gap-1.5 text-sm",
        ok ? "text-success-700 dark:text-success-300" : "text-danger-700 dark:text-danger-300",
        className,
      )}
      {...props}
    >
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}
