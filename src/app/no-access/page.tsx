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

export const metadata: Metadata = {
  title: "No access",
  description: "This account cannot use AIOU Desk yet.",
  robots: { index: false, follow: false },
};

interface Copy {
  title: string;
  text: string;
  steps: string[];
}

const COPY: Record<AccessReason, Copy> = {
  "no-role": {
    title: "Your account is not set up yet",
    text: "You are signed in, but the owner has not given this account a role, so there is nothing for you to open yet.",
    steps: [
      "Tell the owner which email you signed in with.",
      "Ask them to add you on the Team page and choose your role.",
      "Sign in again once they say it is done.",
    ],
  },
  "turned-off": {
    title: "Your access is turned off",
    text: "The owner has turned off this account. Nothing was deleted, and it can be turned back on at any time.",
    steps: [
      "Contact the owner, the person who runs your AIOU Desk.",
      "Ask them to turn your access back on from the Team page.",
      "Sign in again once they say it is done.",
    ],
  },
  ok: {
    title: "You have access",
    text: "This account is set up and turned on, so there is nothing to fix here.",
    steps: [],
  },
};

function StatusIcon({ reason }: { reason: AccessReason }) {
  const ok = reason === "ok";
  const Icon = ok ? CircleCheck : CircleSlash;
  return (
    <span
      className={
        ok
          ? "flex size-11 items-center justify-center rounded-lg bg-success-50 text-success-700 dark:text-success-300"
          : "flex size-11 items-center justify-center rounded-lg bg-warning-50 text-warning-700 dark:text-warning-300"
      }
    >
      <Icon className="size-5" aria-hidden="true" />
    </span>
  );
}

async function Reason() {
  const user = await getCurrentUser();
  if (user === null) redirect("/login");
  const reason = accessReason(user);
  const copy = COPY[reason];
  return (
    <section className="overflow-hidden rounded-lg border border-border bg-card shadow-card md:grid md:grid-cols-[1.15fr_1fr]">
      <div className="p-6 sm:p-8">
        <StatusIcon reason={reason} />
        <h1 className="mt-5 text-2xl leading-tight font-semibold tracking-tight text-balance">{copy.title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{copy.text}</p>
        <dl className="mt-6 rounded-md border border-border bg-background px-3 py-2.5 text-sm">
          <dt className="text-xs font-medium text-muted-foreground">Signed in as</dt>
          <dd className="mt-0.5 font-medium break-all">{user.email}</dd>
        </dl>
      </div>
      <div className="border-t border-border bg-muted/40 p-6 sm:p-8 md:border-t-0 md:border-l">
        {copy.steps.length > 0 ? (
          <>
            <h2 className="text-sm font-semibold">What to do next</h2>
            <ol className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">
              {copy.steps.map((step, i) => (
                <li key={step} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-border bg-background text-xs font-medium text-foreground"
                  >
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <h2 className="text-sm font-semibold">Carry on</h2>
        )}
        <div className={copy.steps.length > 0 ? "mt-8 flex flex-col gap-2.5" : "mt-4 flex flex-col gap-2.5"}>
          {reason === "ok" ? (
            <Link href="/dashboard" className={buttonVariants({})}>
              Open dashboard
            </Link>
          ) : null}
          <form action={logout}>
            <Button type="submit" variant="outline" className="w-full">
              Sign out
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
}

export default function NoAccessPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <PublicHeader current="account" />
      <main id="main" className="flex flex-1 items-start justify-center px-4 py-10 sm:py-16 md:items-center md:pb-24">
        <div className="w-full max-w-3xl">
          <Suspense fallback={<div className="h-72 rounded-lg border border-border bg-card" aria-hidden="true" />}>
            <Reason />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
