import { Block } from "@/components/skeletons";

export default function ProblemsLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading problems">
      <div className="space-y-2">
        <Block className="h-7 w-28" />
        <Block className="h-4 w-96 max-w-full" />
      </div>
      <Block className="h-64 w-full" />
    </div>
  );
}
