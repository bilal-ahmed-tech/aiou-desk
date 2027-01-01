import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** One label and its value, side by side from 360px wide and stacked below that. */
export function DetailRow({ label, children, className }: { label: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "grid gap-1 py-2.5 text-sm min-[360px]:grid-cols-[7.5rem_minmax(0,1fr)] min-[360px]:gap-3 sm:grid-cols-[9rem_minmax(0,1fr)]",
        className,
      )}
    >
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words text-foreground">{children}</dd>
    </div>
  );
}

/** A list of DetailRows with a thin line between them. */
export function DetailList({ children, className }: { children: ReactNode; className?: string }) {
  return <dl className={cn("divide-y divide-border", className)}>{children}</dl>;
}

/** A titled card holding a DetailList: the "Identity", "Contact" panels on a student's page. */
export function DetailCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card as="section">
      <h2 className="border-b border-border px-4 py-2.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {title}
      </h2>
      <DetailList className="px-4">{children}</DetailList>
    </Card>
  );
}
