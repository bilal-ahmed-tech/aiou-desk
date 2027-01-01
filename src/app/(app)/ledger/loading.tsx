import { LedgerBodySkeleton } from "@/components/list-skeletons";
import { Block } from "@/components/skeletons";
import { PageHeader } from "@/components/page-header";

/** Income and expenses while they load: the real title, grey tiles and a table with its real column titles. */
export default function LedgerLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading ledger">
      <PageHeader
        title="Income and expenses"
        description="Money in or out that is not a student payment."
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <Block className="h-9 w-40" />
            <Block className="h-9 w-[114px]" />
            <Block className="hidden h-9 w-[155px] group-data-[role=owner]/shell:block" />
          </div>
        }
      />
      <LedgerBodySkeleton />
    </div>
  );
}
