import type * as React from "react";
import { cn } from "@/lib/utils";

/** A closed-by-default block the reader can open, for setup steps and other detail most people skip. */
export function Disclosure({
  summary,
  className,
  children,
}: {
  summary: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <details className={cn("rounded-md border border-border p-3 text-sm", className)}>
      <summary className="cursor-pointer font-medium">{summary}</summary>
      {children}
    </details>
  );
}
