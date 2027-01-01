import type * as React from "react";
import { cn } from "@/lib/utils";

/** A keyboard key, as drawn in shortcut hints. */
export function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
  return (
    <kbd
      className={cn("rounded border border-border bg-muted px-1.5 py-0.5 font-sans text-[11px] leading-none", className)}
      {...props}
    />
  );
}
