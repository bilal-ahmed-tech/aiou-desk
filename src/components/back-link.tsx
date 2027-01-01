import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const BACK_LINK_CLASS =
  "inline-flex min-h-8 items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline";

/** The small "go back" link with an arrow that sits above a page title. */
export function BackLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn(BACK_LINK_CLASS, className)}>
      <ArrowLeft aria-hidden="true" className="size-3.5" />
      {children}
    </Link>
  );
}

/** The same look for the placeholder version, which is not a link. */
export function BackLinkSkeleton({ children }: { children: ReactNode }) {
  return (
    <span className={BACK_LINK_CLASS}>
      <ArrowLeft aria-hidden="true" className="size-3.5" />
      {children}
    </span>
  );
}
