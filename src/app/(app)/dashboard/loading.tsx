import { Block, InlineBlock, StatusStripSkeleton } from "@/components/skeletons";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { SectionHeading } from "@/components/section-heading";

/**
 * Shown while the dashboard loads: the same blocks, in the same places and sizes, as the real page. The
 * parts only the owner sees are hidden for anyone else (the app frame carries the role).
 */
export default function Loading() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading dashboard">
      <PageHeader
        title="Dashboard"
        description={<InlineBlock className="h-4 w-40" />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Block className="hidden h-10 w-44 group-data-[role=owner]/shell:block" />
            <Block className="h-10 w-36 max-md:hidden" />
          </div>
        }
      />

      <StatusStripSkeleton className="hidden group-data-[role=owner]/shell:grid" />

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SectionHeading>Money</SectionHeading>
          <Block className="h-8 w-36" />
        </div>
        <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 lg:grid-cols-4">
          <Block className="h-32 rounded-xl min-[380px]:col-span-2 lg:col-span-1" />
          <Block className="h-32 rounded-xl" />
          <Block className="h-32 rounded-xl" />
          <Block className="h-32 rounded-xl" />
        </div>
      </div>

      <Card className="hidden h-[326px] group-data-[role=owner]/shell:block" aria-hidden="true" />

      <div className="grid items-stretch gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Block className="h-[32rem] w-full rounded-xl" />
        <Block className="h-80 w-full rounded-xl" />
      </div>
    </div>
  );
}
