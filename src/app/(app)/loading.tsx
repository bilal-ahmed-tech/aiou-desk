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

      {/* KPI row: hero "still to collect" plus three supporting tiles. */}
      <div className="space-y-3">
        <Block className="h-4 w-28" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Block className="h-32 rounded-xl" />
          <Block className="h-32 rounded-xl" />
          <Block className="h-32 rounded-xl" />
          <Block className="h-32 rounded-xl" />
        </div>
      </div>

      {/* "At a glance" strip: a heading and a wrapping row of count chips. */}
      <div className="space-y-3">
        <Block className="h-4 w-24" />
        <div className="flex flex-wrap gap-2">
          <Block className="h-9 w-32 rounded-lg" />
          <Block className="h-9 w-28 rounded-lg" />
          <Block className="h-9 w-36 rounded-lg" />
          <Block className="h-9 w-28 rounded-lg" />
          <Block className="h-9 w-32 rounded-lg" />
          <Block className="h-9 w-24 rounded-lg" />
          <Block className="h-9 w-24 rounded-lg" />
          <Block className="h-9 w-24 rounded-lg" />
          <Block className="h-9 w-24 rounded-lg" />
          <Block className="h-9 w-24 rounded-lg" />
        </div>
      </div>

      {/* Right column first in the DOM, like the page: attention, then
          activity; the money tables take the wide left track on xl. */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6 xl:col-start-2 xl:row-start-1">
          <Block className="h-[26rem] w-full rounded-xl" />
          <Block className="h-80 w-full rounded-xl" />
        </div>

        <div className="min-w-0 space-y-6 xl:col-start-1 xl:row-start-1">
          <Block className="h-4 w-36" />
          <Block className="h-64 w-full rounded-xl" />
          <Block className="h-4 w-44" />
          <Block className="h-28 w-full rounded-xl" />
          <Block className="h-4 w-52" />
          <Block className="h-72 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}
