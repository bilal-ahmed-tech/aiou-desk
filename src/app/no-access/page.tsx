import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CircleCheck, CircleSlash } from "lucide-react";
import { logout } from "@/app/login/actions";
import { PublicHeader } from "@/components/public/public-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { accessReason, type AccessReason } from "@/lib/access-reason";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "No access" };

const COPY: Record<AccessReason, { title: string; text: string }> = {
  "no-role": {
    title: "Your account is not set up yet",
    text: "You are signed in, but the owner has not given your account a role. Ask the owner to add you on the Team page, then sign in again.",
  },
  "turned-off": {
    title: "Your access is turned off",
    text: "The owner has turned off this account. If that is a mistake, ask the owner to turn it back on from the Team page.",
  },
  ok: {
    title: "You have access",
    text: "Your account is set up and turned on, so there is nothing to fix here.",
  },
};

async function Reason() {
  const user = await getCurrentUser();
  if (user === null) redirect("/login");
  const reason = accessReason(user);
  const copy = COPY[reason];
  return (
    <>
      {reason === "ok" ? (
        <span className="flex size-10 items-center justify-center rounded-md border border-border bg-success-50 text-success-700 dark:text-success-300">
          <CircleCheck className="size-5" aria-hidden="true" />
        </span>
      ) : (
        <span className="flex size-10 items-center justify-center rounded-md border border-border bg-warning-50 text-warning-700 dark:text-warning-300">
          <CircleSlash className="size-5" aria-hidden="true" />
        </span>
      )}
      <h1 className="mt-5 text-2xl font-semibold tracking-tight">{copy.title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{copy.text}</p>
      <p className="mt-4 text-sm text-muted-foreground">
        Signed in as <span className="font-medium break-all text-foreground">{user.email}</span>
      </p>
      <div className="mt-8 flex flex-col gap-3">
        {reason === "ok" ? (
          <Link href="/dashboard" className={buttonVariants({})}>
            Open dashboard
          </Link>
        ) : null}
        <form action={logout}>
          <Button type="submit" variant="outline" className="w-full">
            Sign out and use another account
          </Button>
        </form>
      </div>
    </>
  );
}

export default function NoAccessPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <PublicHeader current="account" />
      <main id="main" className="flex flex-1 items-start justify-center px-4 py-10 sm:py-16">
        <div className="w-full max-w-sm">
          <Suspense fallback={<div className="h-64" aria-hidden="true" />}>
            <Reason />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
