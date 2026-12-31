import { AuditTableSkeleton } from "@/components/list-skeletons";
import { Block } from "@/components/skeletons";

const SELECT =
  "flex h-9 w-full min-w-0 max-w-64 items-center rounded-md border border-input bg-card px-3 text-sm sm:w-auto sm:min-w-40";

/** Change history while it loads: real title, filter labels and column titles. */
export default function AuditLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading change history">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">Change history</h1>
        <p className="mt-1 max-w-xl text-sm text-muted-foreground">
          <Block className="mr-1 inline-block h-4 w-52 align-middle" /> Only the owner can see this page.
        </p>
      </header>
      <div aria-hidden="true" className="grid grid-cols-1 items-end gap-3 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap">
        <div className="space-y-1.5">
          <p className="text-sm font-medium">Table</p>
          <div className={SELECT}>All tables</div>
        </div>
        <div className="space-y-1.5">
          <p className="text-sm font-medium">Order</p>
          <div className={SELECT}>Newest first</div>
        </div>
        <div className="flex h-9 items-center justify-center rounded-lg border border-border bg-background px-2.5 text-sm font-medium min-[360px]:col-span-2 sm:col-span-1">
          Show
        </div>
      </div>
      <AuditTableSkeleton />
    </div>
  );
}
