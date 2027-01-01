import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { IconBadge } from "@/components/ui/icon-badge";

/**
 * A centred card for "something went wrong" and "not found" inside the app: an optional icon or code, the title,
 * a sentence, an optional reference to quote, and the button that leads back.
 */
export function StatusPanel({
  icon,
  tone = "warning",
  code,
  title,
  message,
  reference,
  action,
  heading = "h1",
}: {
  icon?: LucideIcon;
  tone?: "warning" | "danger";
  code?: string;
  title: string;
  message: ReactNode;
  reference?: string | undefined;
  action: ReactNode;
  /** Use "p" when the page around it already has its own h1. */
  heading?: "h1" | "p";
}) {
  const Heading = heading;
  return (
    <Card raised className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 py-12 text-center">
      {icon ? <IconBadge icon={icon} tone={tone} /> : null}
      {code ? <p className="font-mono text-sm text-muted-foreground">{code}</p> : null}
      <div className="space-y-1">
        <Heading className="text-lg font-semibold tracking-tight">{title}</Heading>
        <p className="max-w-md text-sm text-muted-foreground">{message}</p>
      </div>
      {reference ? <p className="font-mono text-xs text-muted-foreground">Reference: {reference}</p> : null}
      {action}
    </Card>
  );
}
