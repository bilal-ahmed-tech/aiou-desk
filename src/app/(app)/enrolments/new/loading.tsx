/** Shown while the enrolment wizard loads. Mirrors the step layout. */
function Block({ className }: { className: string }) {
  return (
    <div aria-hidden="true" className={`animate-pulse rounded-md bg-muted ${className}`} />
  );
}

export default function NewEnrolmentLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading enrolment form">
      <div className="space-y-2">
        <Block className="h-7 w-40" />
        <Block className="h-4 w-72 max-w-full" />
      </div>
      <div className="flex items-center gap-2" aria-hidden="true">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="flex flex-1 items-center gap-2 last:flex-none">
            <Block className="size-7 shrink-0 rounded-full" />
            <Block className="hidden h-4 w-16 md:block" />
            {index < 3 ? <Block className="h-px min-w-4 flex-1" /> : null}
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Block className="h-16" />
          <Block className="h-16" />
          <Block className="h-16" />
          <Block className="h-16" />
        </div>
      </div>
    </div>
  );
}
