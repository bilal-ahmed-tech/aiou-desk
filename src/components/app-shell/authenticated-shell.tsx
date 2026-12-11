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
      items={items}
      mobileMenu={
        <Suspense
          fallback={
            <span
              aria-hidden="true"
              className="size-11 animate-pulse rounded-md bg-neutral-200"
            />
          }
        >
          <MobileMenu />
        </Suspense>
      }
      mobileActions={
        <>
          <ThemeToggle compact />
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
