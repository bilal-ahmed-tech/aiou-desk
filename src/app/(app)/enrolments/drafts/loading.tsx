/** Shown while the drafts list loads. */
export default function DraftsLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading drafts">
      <div className="space-y-2">
        <div aria-hidden="true" className="h-7 w-48 animate-pulse rounded-md bg-muted" />
        <div aria-hidden="true" className="h-4 w-80 max-w-full animate-pulse rounded-md bg-muted" />
      </div>
      <div aria-hidden="true" className="divide-y divide-border rounded-xl border border-border bg-card">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="space-y-2 px-4 py-4">
            <div className="h-4 w-40 animate-pulse rounded-md bg-muted" />
            <div className="h-3 w-64 max-w-full animate-pulse rounded-md bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}
