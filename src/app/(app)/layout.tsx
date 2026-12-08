import { Suspense } from "react";
import { AppNav } from "@/components/app-shell/app-nav";
import { UserMenu } from "@/components/app-shell/user-menu";
import { NavSkeleton, UserMenuSkeleton, MainSkeleton } from "@/components/skeletons";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 md:grid md:grid-cols-[15rem_1fr]">
      {/* ── Sidebar ───────────────────────────────────────────────────── */}
      <aside className="hidden md:flex md:flex-col md:border-r md:border-neutral-200 md:bg-white">
        {/* Brand */}
        <div className="flex h-14 shrink-0 items-center border-b border-neutral-200 px-5">
          <span className="text-lg font-semibold tracking-tight text-neutral-900">
            AIOU Desk
          </span>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <Suspense fallback={<NavSkeleton />}>
            <AppNav />
          </Suspense>
        </nav>

        {/* User menu */}
        <div className="shrink-0 border-t border-neutral-200 p-3">
          <Suspense fallback={<UserMenuSkeleton />}>
            <UserMenu />
          </Suspense>
        </div>
      </aside>

      {/* ── Main ─────────────────────────────────────────────────────── */}
      <main className="min-w-0 px-4 py-5 md:px-8 md:py-8">
        <div className="mx-auto max-w-6xl">
          <Suspense fallback={<MainSkeleton />}>{children}</Suspense>
        </div>
      </main>
    </div>
  );
}
