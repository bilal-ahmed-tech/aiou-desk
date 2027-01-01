import { BackLink } from "@/components/back-link";
import { StudentSkeleton } from "@/components/students/student-skeleton";

/** A student's page while it loads: the way back, then the same frame as the real page. */
export default function StudentLoading() {
  return (
    <div className="space-y-5">
      <nav aria-label="Breadcrumb">
        <BackLink href="/students">All students</BackLink>
      </nav>
      <StudentSkeleton />
    </div>
  );
}
