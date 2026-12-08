import { Suspense } from "react";
import { AppNav } from "@/components/app-shell/app-nav";
import { UserMenu } from "@/components/app-shell/user-menu";
import { MainSkeleton, NavSkeleton, UserMenuSkeleton } from "@/components/skeletons";
import { ThemeToggle } from "@/components/theme/theme-toggle";

/**
 * The app shell. On a phone the menu sits across the top; from md up it is a
 * sidebar. The pages inside are rendered in <main>.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 md:grid md:grid-cols-[15rem_1fr]">
      <aside className="border-b border-neutral-200 bg-card md:sticky md:top-0 md:flex md:h-screen md:flex-col md:border-r md:border-b-0">
        <div className="flex items-center justify-between gap-3 px-4 py-3 md:px-5 md:py-4">
          <span className="text-lg font-semibold tracking-tight">AIOU Desk</span>
          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle compact />
            <Suspense fallback={<UserMenuSkeleton />}>
              <UserMenu compact />
            </Suspense>
          </div>
        </div>

        <div className="px-3 pb-3 md:flex-1 md:overflow-y-auto md:py-2">
          <Suspense fallback={<NavSkeleton />}>
            <AppNav />
          </Suspense>
        </div>

        <div className="hidden space-y-3 px-3 pb-4 md:block">
          <Suspense fallback={<UserMenuSkeleton />}>
            <UserMenu />
          </Suspense>
          <ThemeToggle />
        </div>
      </aside>

      <main className="min-w-0 px-4 py-5 md:px-8 md:py-8">
        <div className="mx-auto max-w-[1280px]">
          <Suspense fallback={<MainSkeleton />}>{children}</Suspense>
        </div>
      </main>
    </div>
  );
}
