/** Shown while the students list loads. Mirrors the page layout. */
function Block({ className }: { className: string }) {
  return (
    <div aria-hidden="true" className={`animate-pulse rounded-md bg-muted ${className}`} />
  );
}

function Circle({ className }: { className: string }) {
  return (
    <div aria-hidden="true" className={`animate-pulse rounded-full bg-muted ${className}`} />
  );
}

export default function StudentsLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading students">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="space-y-2">
          <Block className="h-7 w-32" />
          <Block className="h-4 w-48" />
        </div>
        <Block className="h-9 w-32 rounded-md" />
      </div>
      <Block className="h-10 max-w-lg rounded-lg" />
      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="space-y-0">
          {Array.from({ length: 8 }, (_, index) => (
            <div
              key={index}
              className="flex items-center gap-4 border-b border-border px-4 py-3 last:border-0"
            >
              <Circle className="size-8 shrink-0" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <Block className="h-4 w-40 max-w-full" />
                <Block className="h-3 w-28" />
              </div>
              <Block className="hidden h-4 w-32 sm:block" />
              <Block className="hidden h-4 w-24 md:block" />
              <Block className="h-4 w-20" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
