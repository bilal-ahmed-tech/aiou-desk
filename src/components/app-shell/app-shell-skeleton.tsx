import { Suspense } from "react";
import { Block, NavSkeleton } from "@/components/skeletons";
import { PageAreaSkeleton } from "@/components/app-shell/route-skeletons";

/**
 * The whole app frame while the shell resolves: a top bar, a sidebar column
 * and the placeholder of the page being opened (RouteSkeleton picks it by path), so the page area is
 * never blank and the same placeholder carries on when the page itself takes over.
 */
export function AppShellSkeleton() {
  return (
    <div className="min-h-dvh bg-background" role="status" aria-label="Loading">
      <div aria-hidden="true" className="h-14 border-b border-border md:hidden" />
      <div className="md:flex md:items-start">
        <div className="hidden w-60 shrink-0 flex-col gap-4 border-r border-border p-4 md:flex">
          <Block className="h-8 w-32" />
          <NavSkeleton />
          <div className="mt-auto space-y-3">
            <Block className="h-16 w-full" />
            <Block className="h-9 w-full" />
          </div>
        </div>
        <div className="min-w-0 flex-1 p-4 md:p-8">
          <Suspense fallback={null}>
            <PageAreaSkeleton />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
