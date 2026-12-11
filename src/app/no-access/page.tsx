import type { Metadata } from "next";
import Link from "next/link";
import { CircleSlash } from "lucide-react";
import { logout } from "@/app/login/actions";
import { AiouLogo } from "@/components/brand/aiou-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button, buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "No access" };

export default function NoAccessPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
      <div className="absolute top-6 right-6">
        <ThemeToggle compact />
      </div>
      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-6 shadow-card sm:p-8">
        <div className="flex items-center gap-2.5">
          <AiouLogo height={28} />
          <span className="text-[15px] font-semibold tracking-tight">AIOU Desk</span>
        </div>
        <span className="mt-6 flex size-10 items-center justify-center rounded-md border border-border bg-warning-50 text-warning-700 dark:text-warning-300">
          <CircleSlash className="size-5" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-xl font-semibold tracking-tight">No access yet</h1>
        <p className="mt-2 mb-7 text-sm leading-relaxed text-muted-foreground">
          You are signed in, but your account has not been given a role, or it has been turned
          off. Ask the owner to set it up.
        </p>
        <form action={logout}>
          <Button type="submit" variant="outline" className="w-full">
            Sign out
          </Button>
        </form>
        <p className="mt-5 text-center text-xs text-muted-foreground">
          Think this is a mistake?{" "}
          <Link href="/login" className={buttonVariants({ variant: "link", size: "sm" })}>
            Sign in with another account
          </Link>
        </p>
      </div>
    </main>
  );
}
