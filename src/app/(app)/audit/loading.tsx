import { Block, TableCardSkeleton } from "@/components/skeletons";

export default function AuditLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading change history">
      <div className="space-y-2">
        <Block className="h-7 w-28" />
        <Block className="h-4 w-96 max-w-full" />
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <Block className="h-16 w-44" />
        <Block className="h-16 w-40" />
        <Block className="h-9 w-20" />
      </div>
      <TableCardSkeleton rows={10} label="Loading audit entries" />
    </div>
  );
}
