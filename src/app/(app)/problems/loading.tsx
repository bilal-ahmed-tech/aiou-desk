import { Block } from "@/components/skeletons";
import { PageHeader } from "@/components/page-header";

export default function ProblemsLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading problems">
      <PageHeader
        title="Problems"
        description="Pages or buttons that failed, newest first. Kept for 90 days. Names, ID card numbers and phone numbers are never saved here."
        wide
      />
      <Block className="h-48 w-full rounded-lg" />
    </div>
  );
}
