import { Block, TableCardSkeleton } from "@/components/skeletons";

export default function PaymentsLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading payments">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="space-y-2">
          <Block className="h-7 w-32" />
          <Block className="h-4 w-64 max-w-full" />
        </div>
        <Block className="h-8 w-44" />
      </div>
      <Block className="h-9 w-full max-w-lg" />
      <TableCardSkeleton rows={10} label="Loading payments" />
    </div>
  );
}
