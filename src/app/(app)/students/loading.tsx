import { buttonVariants } from "@/components/ui/button";
import { StudentsTableSkeleton } from "@/components/list-skeletons";
import { SearchSkeleton, TitleSkeleton } from "@/components/skeletons";

/** The students list while it loads: the real title, search box and column titles, grey where the data goes. */
export default function StudentsLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading students">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <TitleSkeleton title="Students" hintWidth="w-40" />
        <span className={buttonVariants()}>New enrolment</span>
      </header>
      <SearchSkeleton placeholder="Name, CNIC or phone" />
      <StudentsTableSkeleton />
    </div>
  );
}
