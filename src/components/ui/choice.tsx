import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * One checkbox or radio button with its words: the label, and an optional smaller line of help under it.
 * `boxed` draws it as a choice card that fills when picked (for a few large options side by side).
 * Pass everything the input needs (name, value, checked, onChange, disabled) straight through.
 */
export function Choice({
  type,
  label,
  hint,
  boxed = false,
  className,
  ...input
}: Omit<React.ComponentProps<"input">, "type" | "className"> & {
  type: "checkbox" | "radio";
  label: React.ReactNode;
  hint?: React.ReactNode;
  boxed?: boolean;
  className?: string;
}) {
  return (
    <label
      className={cn(
        "flex items-start gap-2 text-sm",
        input.disabled ? "cursor-not-allowed text-muted-foreground" : "cursor-pointer",
        boxed &&
          "min-h-11 gap-3 rounded-lg border border-border bg-card px-3 py-2.5 has-[:checked]:border-primary has-[:checked]:bg-accent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
        className,
      )}
    >
      <input type={type} className="mt-0.5 size-4 shrink-0 accent-primary" {...input} />
      <span className="min-w-0">
        <span className={cn(boxed && hint ? "block font-medium" : undefined)}>{label}</span>
        {hint ? <span className="block text-xs text-muted-foreground">{hint}</span> : null}
      </span>
    </label>
  );
}
