import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * A sideways-scrolling area for a table that is wider than the screen. It can be reached with the keyboard, so
 * people who do not use a mouse can scroll it. `focusable={false}` is for loading placeholders, which are hidden
 * from the keyboard.
 */
export function ScrollX({
  focusable = true,
  className,
  ...props
}: React.ComponentProps<"div"> & { focusable?: boolean }) {
  return (
    <div
      data-slot="scroll-x"
      tabIndex={focusable ? 0 : undefined}
      className={cn(
        "overflow-x-auto scroll-x focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
      {...props}
    />
  );
}
