import type { Metadata } from "next";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Welcome",
  description: "Admissions, fees and payments for an AIOU education agent's desk.",
};

const FEATURES = [
  {
    title: "Enrol a student once",
    text: "Enter the student's details, the programme and the first year's fee. The admission is created together with the student.",
  },
  {
    title: "Fees one year at a time",
    text: "The dashboard reminds you when a student's next year is not entered yet. Add it when the student comes back.",
  },
  {
    title: "Payments and balances",
    text: "See what each student has paid and what is still due, and which balances are due now.",
  },
  {
    title: "Follow each admission",
    text: "Track advance, in process, objection, confirmed and cancelled admissions, with objections and checks listed until they are done.",
  },
  {
    title: "Owner and assistant roles",
    text: "Assistants never see AIOU fees, commission or net, and only the owner can give a discount.",
  },
] as const;

/** What a signed-out visitor sees at the address "/". Plain on purpose: no sign-up, no marketing. */
export default function WelcomePage() {
  return (
    <div className="min-h-screen bg-neutral-50">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:shadow-card"
      >
        Skip to the content
      </a>

      <header className="border-b border-neutral-200 bg-card">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4">
          <span className="text-lg font-semibold tracking-tight">AIOU Desk</span>
          <div className="flex items-center gap-3">
            <ThemeToggle compact />
            <Link href="/login" className={buttonVariants({})}>
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-5xl px-4 py-12 sm:py-16">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            Admissions, fees and payments for your AIOU desk
          </h1>
          <p className="mt-4 text-base text-neutral-700">
            One place to enrol students, record each year&apos;s fees, collect payments and see
            what needs attention today. It is for the owner and the assistants of one agency, so
            you need an account to enter.
          </p>
          <div className="mt-6">
            <Link href="/login" className={buttonVariants({ size: "lg" })}>
              Sign in
            </Link>
          </div>
        </div>

        <section aria-labelledby="features-heading" className="mt-14">
          <h2 id="features-heading" className="text-sm font-semibold">
            What it does
          </h2>
          <dl className="mt-3 divide-y divide-neutral-200 border-y border-neutral-200">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="grid gap-1 py-4 sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-6"
              >
                <dt className="text-sm font-medium">{feature.title}</dt>
                <dd className="text-sm text-neutral-700">{feature.text}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
    </div>
  );
}
