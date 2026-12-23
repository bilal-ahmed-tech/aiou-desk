import type { Metadata } from "next";
import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { PublicHeader } from "@/components/public/public-header";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <PublicHeader current="account" />
      <main id="main" className="flex flex-1 items-start justify-center px-4 py-10 sm:py-16 md:items-center md:pb-24">
        <section className="w-full max-w-md rounded-lg border border-border bg-card p-6 text-center shadow-card sm:p-8">
          <span className="mx-auto flex size-11 items-center justify-center rounded-lg bg-warning-50 text-warning-700 dark:text-warning-300">
            <FileQuestion className="size-5" aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-2xl leading-tight font-semibold tracking-tight text-balance">Page not found</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            This page does not exist, or the link is old. Check the address, or go back to the dashboard.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <Link href="/dashboard" className={buttonVariants({})}>
              Open dashboard
            </Link>
            <Link href="/" className={buttonVariants({ variant: "outline" })}>
              Home
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
