import Link from "next/link";
import { UserPlus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";

/**
 * Shown above the normal dashboard on a brand-new account. The page below it
 * keeps its full shape with zeroes, so the first real student only fills it in.
 */
export function EmptyDashboard() {
  return (
    <EmptyState
      layout="bar"
      title="No students yet. Everything below fills in as you enrol them."
      action={
        <Link href="/enrolments/new" className={buttonVariants({ size: "sm" })}>
        <UserPlus aria-hidden="true" />
        Add the first enrolment
      </Link>
      }
    />
  );
}
