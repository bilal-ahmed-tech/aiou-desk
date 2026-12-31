import { Block } from "@/components/skeletons";

export default function ProblemsLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading problems">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">Problems</h1>
        <p className="mt-1 max-w-xl text-sm text-muted-foreground">
          Pages or buttons that failed, newest first. Kept for 90 days. Names, ID card numbers and phone numbers are never saved here.
        </p>
      </header>
      <Block className="h-48 w-full rounded-lg" />
    </div>
  );
}
