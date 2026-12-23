/** Shown while the dashboard loads: the same shape as the real page. */

function Block({ className }: { className: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-md bg-muted ${className}`}
    />
  );
}

export default function Loading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading dashboard">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="space-y-2">
          <Block className="h-7 w-36" />
          <Block className="h-4 w-80 max-w-full" />
        </div>
        <div className="flex items-center gap-3">
          <Block className="h-11 w-44" />
          <Block className="h-11 w-36" />
        </div>
      </div>

      {/* Money: one row of four figures, the first full width on a phone. */}
      <div className="space-y-3">
        <Block className="h-4 w-28" />
        <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 lg:grid-cols-4">
          <Block className="h-32 rounded-xl min-[380px]:col-span-2 lg:col-span-1" />
          <Block className="h-32 rounded-xl" />
          <Block className="h-32 rounded-xl" />
          <Block className="h-32 rounded-xl" />
        </div>
      </div>

      {/* Work on the left, recent activity on the right from xl. */}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Block className="h-[32rem] w-full rounded-xl" />
        <Block className="h-80 w-full rounded-xl" />
      </div>
    </div>
  );
}
