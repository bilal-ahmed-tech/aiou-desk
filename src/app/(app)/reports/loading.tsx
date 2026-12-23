import { Block, TableCardSkeleton } from "@/components/skeletons";

export default function ReportsLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading reports">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="space-y-2">
          <Block className="h-7 w-40" />
          <Block className="h-4 w-80 max-w-full" />
        </div>
        <div className="flex items-center gap-2">
          <Block className="h-7 w-28" />
          <Block className="h-7 w-32" />
          <Block className="h-7 w-36" />
          <Block className="h-7 w-40" />
        </div>
      </div>
      <TableCardSkeleton rows={12} label="Loading monthly report" />
      <div className="space-y-3">
        <Block className="h-5 w-48" />
        <TableCardSkeleton rows={5} label="Loading commission report" />
      </div>
    </div>
  );
}
