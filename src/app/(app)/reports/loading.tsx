import { ReportsBodySkeleton } from "@/components/list-skeletons";
import { Block } from "@/components/skeletons";
import { PageHeader } from "@/components/page-header";

/** The yearly report while it loads: real title words and section titles, grey where the figures go. */
export default function ReportsLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading reports">
      <PageHeader
        title={<>Report for <Block className="inline-block h-5 w-12 align-middle" /></>}
        description="Every month, and the commission from each confirmed admission."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Block className="h-8 w-28" />
            <Block className="h-8 w-8" />
            <Block className="h-8 w-16" />
            <Block className="h-8 w-[4.5rem]" />
            <Block className="h-8 w-[4.5rem]" />
          </div>
        }
        className="print:block"
      />
      <ReportsBodySkeleton />
    </div>
  );
}
