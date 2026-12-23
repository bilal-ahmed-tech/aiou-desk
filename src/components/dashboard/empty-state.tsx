import Link from "next/link";
import { UserPlus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

/**
 * Shown above the normal dashboard on a brand-new account. The page below it
 * keeps its full shape with zeroes, so the first real student only fills it in.
 */
export function EmptyDashboard() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-border bg-card px-4 py-3">
      <p className="text-sm text-muted-foreground">
        No students yet. Everything below fills in as you enrol them.
      </p>
      <Link href="/enrolments/new" className={buttonVariants({ size: "sm" })}>
        <UserPlus aria-hidden="true" />
        Add the first enrolment
      </Link>
    </div>
  );
}
