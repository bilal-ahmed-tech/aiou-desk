import Link from "next/link";
import { StudentSkeleton } from "@/components/students/student-skeleton";

/** A student's page while it loads: the way back, then the same frame as the real page. */
export default function StudentLoading() {
  return (
    <div className="space-y-5">
      <nav aria-label="Breadcrumb">
        <Link href="/students" className="text-sm text-muted-foreground">
          ← All students
        </Link>
      </nav>
      <StudentSkeleton />
    </div>
  );
}
