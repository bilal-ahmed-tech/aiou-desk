import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { SectionHeading } from "@/components/section-heading";

/**
 * The one section every part of the admission and student pages uses. The title and the
 * actions sit on the page, above the card, and the card holds only the content. Tables pass `flush` so rows reach the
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
    <section aria-labelledby={id} className={cn("space-y-3", className)}>
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <SectionHeading id={id}>
          {title}
        </SectionHeading>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </header>
      <Card raised clip className={flush ? undefined : "px-4 py-3 sm:px-5"}>
        {children}
      </Card>
    </section>
  );
}
