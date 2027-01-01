import { PaymentFilterNav } from "@/components/payments/payment-filter-nav";
import { PageHeader } from "@/components/page-header";
import { PaymentsTableSkeleton } from "@/components/list-skeletons";
import { InlineBlock, SearchSkeleton } from "@/components/skeletons";

/** The payments list while it loads: real title, status switch, search box and column titles. */
export default function PaymentsLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading payments">
      <PageHeader
        title="Payments"
        description={<InlineBlock className="h-4 w-48" />}
        actions={<PaymentFilterNav current="posted" q="" />}
        live
      />
      <SearchSkeleton placeholder="Student, receipt no or note" />
      <PaymentsTableSkeleton />
    </div>
  );
}
