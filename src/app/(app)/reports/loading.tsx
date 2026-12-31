import { ReportsBodySkeleton } from "@/components/list-skeletons";
import { Block } from "@/components/skeletons";

/** The yearly report while it loads: real title words and section titles, grey where the figures go. */
export default function ReportsLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading reports">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Report for <Block className="inline-block h-5 w-12 align-middle" />
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">Every month, and the commission from each confirmed admission.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Block className="h-8 w-28" />
          <Block className="h-8 w-8" />
          <Block className="h-8 w-16" />
          <Block className="h-8 w-[4.5rem]" />
          <Block className="h-8 w-[4.5rem]" />
        </div>
      </header>
      <ReportsBodySkeleton />
    </div>
  );
}
