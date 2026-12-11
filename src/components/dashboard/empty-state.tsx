import Link from "next/link";
import { UserPlus } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { buttonVariants } from "@/components/ui/button";

/**
 * What a brand-new account sees: one clear next step instead of a page of
 * zeroes and empty lists.
 */
export function EmptyDashboard() {
  return (
    <EmptyState
      icon={UserPlus}
      title="No students yet"
      className="py-14"
      action={
        <Link href="/enrolments/new" className={buttonVariants({ size: "lg" })}>
          <UserPlus aria-hidden="true" />
          Add the first enrolment
        </Link>
      }
    >
      Add your first enrolment to start tracking admissions, fees and payments. The
      dashboard will fill in as students come in.
    </EmptyState>
  );
}
