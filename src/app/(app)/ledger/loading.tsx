import { Block, TableCardSkeleton } from "@/components/skeletons";

export default function LedgerLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading ledger">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="space-y-2">
          <Block className="h-7 w-44" />
          <Block className="h-4 w-72 max-w-full" />
        </div>
        <div className="flex items-center gap-3">
          <Block className="h-9 w-40" />
          <Block className="h-9 w-28" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 lg:grid-cols-3">
        <Block className="h-24" />
        <Block className="h-24" />
        <Block className="h-24" />
      </div>
      <TableCardSkeleton rows={8} label="Loading entries" />
    </div>
  );
}
