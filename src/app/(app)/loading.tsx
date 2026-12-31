import { Block, StatusStripSkeleton } from "@/components/skeletons";

/**
 * Shown while the dashboard loads: the same blocks, in the same places and sizes, as the real page. The
 * parts only the owner sees are hidden for anyone else (the app frame carries the role).
 */
export default function Loading() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading dashboard">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Dashboard</h1>
          <Block className="mt-1.5 h-4 w-40" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Block className="hidden h-10 w-44 group-data-[role=owner]/shell:block" />
          <Block className="h-10 w-36 max-md:hidden" />
        </div>
      </div>

      <StatusStripSkeleton className="hidden group-data-[role=owner]/shell:grid" />

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-foreground">Money</h2>
          <Block className="h-8 w-36" />
        </div>
        <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 lg:grid-cols-4">
          <Block className="h-32 rounded-xl min-[380px]:col-span-2 lg:col-span-1" />
          <Block className="h-32 rounded-xl" />
          <Block className="h-32 rounded-xl" />
          <Block className="h-32 rounded-xl" />
        </div>
      </div>

      <div className="hidden h-[326px] rounded-xl border border-border bg-card group-data-[role=owner]/shell:block" aria-hidden="true" />

      <div className="grid items-stretch gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Block className="h-[32rem] w-full rounded-xl" />
        <Block className="h-80 w-full rounded-xl" />
      </div>
    </div>
  );
}
