import { Suspense } from "react";
import Link from "next/link";
import { DeskLogo } from "@/components/brand/desk-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";

/**
 * Which page this is, so the button does not point at itself. "account" is for pages shown to a
 * signed-in person who cannot use the app yet: no marketing links and no Sign in button.
 */
type Current = "home" | "login" | "account";

const LINKS = [
  { href: "/#features", label: "Features" },
  { href: "/#how", label: "How it works" },
] as const;

/** "Open dashboard" for someone already signed in, "Sign in" for everyone else. */
async function SessionButton({ current }: { current: Current }) {
  if (current === "account") return null;
  let signedIn = false;
  try {
    const user = await getCurrentUser();
    signedIn = user !== null && user.isActive && !user.mustChangePassword;
  } catch {
    // A failed lookup must not break the public page. Treat the visitor as signed out.
  }
  if (signedIn) {
    return (
      <Link href="/dashboard" className={buttonVariants({})}>
        Open dashboard
      </Link>
    );
  }
  if (current !== "home") return null;
  return (
    <Link href="/login" className={buttonVariants({})}>
      Sign in
    </Link>
  );
}

/** The bar at the top of every public page: the landing page and the sign-in page. */
export function PublicHeader({ current }: { current: Current }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:shadow-card"
      >
        Skip to the content
      </a>
      <header className="sticky top-0 z-40 border-b border-border bg-background">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
          <Link href="/" className="flex min-h-9 min-w-0 items-center gap-2.5" aria-label="AIOU Desk, home">
            <DeskLogo size={22} nameClassName="hidden min-[360px]:inline" />
          </Link>
          {current === "account" ? null : (
            <nav aria-label="Page" className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
              {LINKS.map((link) => (
                <Link key={link.href} href={link.href} className="transition-colors duration-150 hover:text-foreground">
                  {link.label}
                </Link>
              ))}
            </nav>
          )}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <Suspense
              fallback={
                current !== "home" ? null : (
                  <Link href="/login" className={buttonVariants({})}>
                    Sign in
                  </Link>
                )
              }
            >
              <SessionButton current={current} />
            </Suspense>
          </div>
        </div>
      </header>
    </>
  );
}
