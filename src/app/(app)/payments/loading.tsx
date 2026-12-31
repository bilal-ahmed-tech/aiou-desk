import { PaymentsTableSkeleton } from "@/components/list-skeletons";
import { SearchSkeleton, TitleSkeleton } from "@/components/skeletons";

/** The payments list while it loads: real title, status switch, search box and column titles. */
export default function PaymentsLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading payments">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <TitleSkeleton title="Payments" hintWidth="w-48" />
        <nav aria-label="Payment status" className="flex items-center gap-0.5 rounded-md bg-muted p-0.5 text-sm">
          <span className="rounded-sm bg-card px-3 py-1 font-medium text-foreground shadow-sm">Active</span>
          <span className="rounded-sm px-3 py-1 font-medium text-muted-foreground">Cancelled</span>
          <span className="rounded-sm px-3 py-1 font-medium text-muted-foreground">All</span>
        </nav>
      </header>
      <SearchSkeleton placeholder="Student, receipt no or note" />
      <PaymentsTableSkeleton />
    </div>
  );
}
