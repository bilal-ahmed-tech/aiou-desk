import { Block } from "@/components/skeletons";

export default function TeamLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading team">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="space-y-2">
          <Block className="h-7 w-20" />
          <Block className="h-4 w-96 max-w-full" />
        </div>
        <Block className="h-9 w-28" />
      </div>
      <div className="divide-y divide-border rounded-lg border border-border bg-card">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="space-y-1.5">
              <Block className="h-4 w-40" />
              <Block className="h-3 w-56 max-w-full" />
            </div>
            <Block className="h-7 w-32" />
          </div>
        ))}
      </div>
    </div>
  );
}
