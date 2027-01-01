import { PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { StudentsTableSkeleton } from "@/components/list-skeletons";
import { InlineBlock, SearchSkeleton } from "@/components/skeletons";

/** The students list while it loads: the real title, search box and column titles, grey where the data goes. */
export default function StudentsLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading students">
      <PageHeader
        title="Students"
        description={<InlineBlock className="h-4 w-40" />}
        actions={<span className={buttonVariants()}>New enrolment</span>}
        live
      />
      <SearchSkeleton placeholder="Name, CNIC or phone" />
      <StudentsTableSkeleton />
    </div>
  );
}
