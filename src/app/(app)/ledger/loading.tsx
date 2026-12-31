import { LedgerBodySkeleton } from "@/components/list-skeletons";
import { Block } from "@/components/skeletons";

/** Income and expenses while they load: the real title, grey tiles and a table with its real column titles. */
export default function LedgerLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading ledger">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1 basis-60">
          <h1 className="text-xl font-semibold tracking-tight">Income and expenses</h1>
          <p className="mt-1 text-sm text-muted-foreground">Money in or out that is not a student payment.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Block className="h-9 w-40" />
          <Block className="h-9 w-[114px]" />
          <Block className="hidden h-9 w-[155px] group-data-[role=owner]/shell:block" />
        </div>
      </header>
      <LedgerBodySkeleton />
    </div>
  );
}
