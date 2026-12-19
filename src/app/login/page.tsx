import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { HeroDemo } from "@/components/landing/hero-demo";
import { PublicHeader } from "@/components/public/public-header";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to AIOU Desk with the email and password the owner gave you.",
  alternates: { canonical: "/login" },
  robots: { index: false, follow: true },
};

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <PublicHeader current="login" />
      <main id="main" className="grid flex-1 lg:grid-cols-2">
        <div className="flex items-center justify-center px-4 py-10 sm:px-12 lg:px-16">
          <div className="w-full max-w-sm">
            <Link
              href="/"
              className="inline-flex min-h-8 items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
            >
              <ArrowLeft aria-hidden="true" className="size-3.5" />
              Back to home
            </Link>
            <h1 className="mt-8 text-2xl font-semibold tracking-tight">Sign in</h1>
            <p className="mt-2 mb-8 text-sm leading-relaxed text-muted-foreground">
              Use the account the owner gave you.
            </p>
            <Suspense>
              <LoginForm />
            </Suspense>
            <p className="mt-8 text-sm leading-relaxed text-muted-foreground">
              Assistant who forgot the password? Ask the owner to reset it for you.{" "}
              <Link
                href="/forgot-password"
                className="inline-flex min-h-8 items-center text-foreground underline underline-offset-4"
              >
                Owner: use a recovery code
              </Link>
            </p>
          </div>
        </div>
        <div className="hidden flex-col justify-center gap-4 border-l border-border bg-muted/40 p-12 lg:flex xl:p-16">
          <p className="max-w-md text-sm text-muted-foreground">
            The dashboard you will see after signing in, with made-up names.
          </p>
          <div className="w-full max-w-lg">
            <HeroDemo />
          </div>
        </div>
      </main>
    </div>
  );
}
