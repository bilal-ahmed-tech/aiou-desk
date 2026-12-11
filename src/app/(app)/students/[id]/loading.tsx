/** Shown while a student's record loads. Mirrors the detail page layout. */
function Block({ className }: { className: string }) {
  return (
    <div aria-hidden="true" className={`animate-pulse rounded-md bg-muted ${className}`} />
  );
}

function Circle({ className }: { className: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-full bg-muted ${className}`}
    />
  );
}

export default function StudentLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading student">
      <Block className="h-4 w-24" />
      <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <Circle className="size-16" />
            <div className="space-y-2">
              <Block className="h-6 w-48" />
              <Block className="h-4 w-36" />
              <div className="flex gap-2 pt-1">
                <Block className="h-6 w-28 rounded-full" />
                <Block className="h-6 w-28 rounded-full" />
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Block className="h-9 w-24 rounded-md" />
            <Block className="h-9 w-20 rounded-md" />
            <Block className="h-9 w-24 rounded-md" />
          </div>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="space-y-6">
          <div className="space-y-3">
            <Block className="h-4 w-16" />
            <div className="space-y-3 rounded-lg border border-border bg-card px-4 py-3">
              {Array.from({ length: 6 }, (_, index) => (
                <Block key={index} className="h-4 w-full" />
              ))}
            </div>
          </div>
          <div className="space-y-3">
            <Block className="h-4 w-20" />
            <div className="rounded-lg border border-border bg-card px-4 py-3">
              <Block className="h-4 w-3/4" />
            </div>
          </div>
        </div>
        <div className="space-y-3">
          <Block className="h-4 w-20" />
          <div className="rounded-lg border border-border bg-card p-4">
            <div className="space-y-3">
              {Array.from({ length: 3 }, (_, index) => (
                <Block key={index} className="h-10 w-full" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
