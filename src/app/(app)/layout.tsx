import { Suspense } from "react";
import { AuthenticatedShell } from "@/components/app-shell/authenticated-shell";
import { AppShellSkeleton } from "@/components/skeletons";

/**
 * The app shell. On a phone the top bar carries a button that opens a
 * slide-over menu; from md up the menu is a collapsible sidebar (full,
 * icon rail or hidden — remembered in a cookie). Pages render in <main>.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<AppShellSkeleton />}>
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}
