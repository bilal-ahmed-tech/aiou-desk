import { Suspense } from "react";
import { cookies } from "next/headers";
import { requireActiveUser } from "@/lib/auth";
import { navFor } from "@/lib/nav";
import { AppShell, SIDEBAR_COOKIE, type SidebarState } from "@/components/app-shell/app-shell";
import { AppNav } from "@/components/app-shell/app-nav";
import { MobileMenu } from "@/components/app-shell/mobile-menu";
import { SidebarUser, UserMenu } from "@/components/app-shell/user-menu";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import {
  MainSkeleton,
  NavSkeleton,
  SidebarUserSkeleton,
  UserMenuSkeleton,
} from "@/components/skeletons";

function parseSidebarState(value: string | undefined): SidebarState {
  return value === "rail" || value === "hidden" ? value : "expanded";
}

/**
 * Server half of the app shell: reads the sidebar cookie, resolves the nav
 * items for the topbar, and hands the presentational pieces to <AppShell />.
 * Everything that needs the signed-in user stays inside its own Suspense so
 * the page itself can still stream.
 */
export async function AuthenticatedShell({ children }: { children: React.ReactNode }) {
  const [store, user] = await Promise.all([cookies(), requireActiveUser()]);
  const items = navFor(user.role).map(({ href, label }) => ({ href, label }));

  return (
    <AppShell
      initialState={parseSidebarState(store.get(SIDEBAR_COOKIE)?.value)}
      role={user.role}
      items={items}
      mobileMenu={
        <Suspense
          fallback={
            <div
              aria-hidden="true"
              className="fixed inset-x-0 bottom-0 z-40 h-14 border-t border-border bg-card md:hidden"
            />
          }
        >
          <MobileMenu />
        </Suspense>
      }
      mobileActions={
        <>
          <ThemeToggle />
          <Suspense fallback={<UserMenuSkeleton />}>
            <UserMenu />
          </Suspense>
        </>
      }
      actions={<ThemeToggle />}
      nav={
        <Suspense fallback={<NavSkeleton />}>
          <AppNav />
        </Suspense>
      }
      sidebarFooter={
        <Suspense fallback={<SidebarUserSkeleton />}>
          <SidebarUser />
        </Suspense>
      }
    >
      <Suspense fallback={<MainSkeleton />}>{children}</Suspense>
    </AppShell>
  );
}
