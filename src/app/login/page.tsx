import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { AiouLogo } from "@/components/brand/aiou-logo";
import { MockImage } from "@/components/media/mock-image";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

const PANEL_POINTS = [
  "Enrol students and collect fees year by year",
  "Print vouchers students can trust",
  "Owner and assistant roles, kept apart",
] as const;

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh bg-background text-foreground lg:h-dvh lg:grid-cols-2 lg:overflow-hidden">
      <div className="absolute top-6 right-6 z-10 sm:top-8 sm:right-8">
        <ThemeToggle compact />
      </div>
      <div className="flex flex-col justify-between px-6 py-8 sm:px-12 lg:min-h-0 lg:overflow-y-auto lg:px-16">
        <Link href="/" className="inline-flex w-fit items-center gap-3">
          <AiouLogo height={34} />
          <span className="text-lg font-semibold tracking-tight">AIOU Desk</span>
        </Link>
        <div className="mx-auto w-full max-w-sm py-12">
          <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
          <p className="mt-2 mb-8 text-sm leading-relaxed text-muted-foreground">
            Sign in with the account the owner gave you.
          </p>
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
        <p className="text-xs text-muted-foreground">
          Having trouble? Ask the owner to reset your password.
        </p>
      </div>
      <div className="hidden min-h-0 flex-col justify-center gap-8 overflow-hidden border-l border-border bg-muted/40 p-12 lg:flex xl:p-16">
        <div className="max-w-md shrink-0">
          <p className="text-2xl font-semibold tracking-tight text-balance xl:text-3xl">
            Admissions, fees and payments — one desk for the whole agency.
          </p>
          <ul className="mt-6 space-y-3">
            {PANEL_POINTS.map((point) => (
              <li key={point} className="flex items-start gap-3 text-sm text-muted-foreground">
                <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
        </div>
        <figure className="flex min-h-0 w-full max-w-lg flex-1 flex-col overflow-hidden rounded-lg border border-border bg-card shadow-card">
          <div className="shrink-0 border-b border-border bg-muted/50 px-4 py-2.5">
            <span className="text-sm font-medium">Dashboard</span>
          </div>
          <div className="min-h-0 flex-1 p-3">
            <div className="relative h-full w-full overflow-hidden rounded-md">
              <MockImage
                file="login-side.png"
                width={1200}
                height={1400}
                fill
                alt="Tall mockup of the AIOU Desk dashboard on a laptop, showing the all-months totals and the needs-attention list."
              />
            </div>
          </div>
        </figure>
      </div>
    </main>
  );
}
