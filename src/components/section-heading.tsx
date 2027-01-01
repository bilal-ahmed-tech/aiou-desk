import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * A heading for a part of a page. `size="section"` is for a main part (Money by month, Student, Fees);
 * `size="sub"` is for a smaller group inside a card. The level (h2, h3) follows the page outline.
 */
export function SectionHeading({
  as: Tag = "h2",
  size = "section",
  className,
  ...props
}: React.ComponentProps<"h2"> & { as?: "h2" | "h3"; size?: "section" | "sub" }) {
  return (
    <Tag
      className={cn(size === "section" ? "text-base font-semibold tracking-tight text-foreground" : "text-sm font-semibold text-foreground", className)}
      {...props}
    />
  );
}
