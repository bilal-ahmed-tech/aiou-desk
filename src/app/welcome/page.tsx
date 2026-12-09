import type { Metadata } from "next";
import Link from "next/link";
import { EnrolDemo } from "@/components/landing/enrol-demo";
import { FeesDemo } from "@/components/landing/fees-demo";
import { HeroDemo } from "@/components/landing/hero-demo";
import { MockImage } from "@/components/media/mock-image";
import { AiouLogo } from "@/components/brand/aiou-logo";
import { PaymentsDemo } from "@/components/landing/payments-demo";
import { RolesDemo } from "@/components/landing/roles-demo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Welcome",
  description: "Admissions, fees and payments for an AIOU education agent's desk.",
};

const FEATURES = [
  {
    id: "dashboard",
    title: "One dashboard for every month",
    text: "Open the desk and see the whole picture first: what came in, what is still to collect and what needs you today. Pick a month only when you want to narrow it down.",
    demo: <HeroDemo />,
  },
  {
    id: "enrol",
    title: "Enrol a student in one pass",
    text: "Enter the student, the programme and the first year's fee. The student and the admission are created together, and a student who is already saved is found by CNIC instead of being entered twice.",
    demo: <EnrolDemo />,
  },
  {
    id: "fees",
    title: "Fees one year at a time",
    text: "A student comes for Matric and pays for one year. You enter that year only. When the next year is due, the dashboard reminds you, and you add it when the student comes back.",
    demo: <FeesDemo />,
  },
  {
    id: "payments",
    title: "Payments and balances that add up",
    text: "Record each payment with its method and date. It fills the oldest unpaid fee first, keeps any extra as credit, and the balance is always worked out for you. A payment is never deleted, only voided with a reason.",
    demo: <PaymentsDemo />,
  },
  {
    id: "voucher",
    title: "A voucher you control",
    text: "Print a fee voucher with the AIOU logo and tick exactly what should appear: the fees, the pending amount, the payments, the total and remaining fee, and a Paid to line. Nothing prints that you did not choose.",
    demo: (
      <MockImage
        file="feature-voucher.png"
        width={1200}
        height={800}
        alt="Screenshot of the printable fee voucher: the AIOU logo at the top, a table of fees with paid and remaining amounts, and a Paid to line at the bottom."
      />
    ),
  },
  {
    id: "roles",
    title: "Owner and assistant, kept apart",
    text: "Assistants can enrol, record payments and follow up. The AIOU fee, the commission and the net are never sent to their screen, and only the owner can give a discount. The database enforces this, not just the page.",
    demo: <RolesDemo />,
  },
] as const;

const STEPS = [
  { title: "Enrol", text: "Add the student and the first year's fee." },
  { title: "Follow up", text: "The dashboard lists balances, objections and next-year fees." },
  { title: "Close the year", text: "Add the next year, record the payments, confirm the admission." },
] as const;

/** What a signed-out visitor sees at the address "/". */
export default function WelcomePage() {
  return (
    <div className="min-h-screen bg-neutral-50">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:shadow-card"
      >
        Skip to the content
      </a>

      <header className="sticky top-0 z-40 border-b border-neutral-200 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
          <Link href="/" className="text-lg font-semibold tracking-tight">
            AIOU Desk
          </Link>
          <nav aria-label="Page" className="hidden items-center gap-6 text-sm text-neutral-700 md:flex">
            <a href="#features" className="hover:text-neutral-950">Features</a>
            <a href="#how" className="hover:text-neutral-950">How it works</a>
          </nav>
          <div className="flex items-center gap-3">
            <ThemeToggle compact />
            <Link href="/login" className={buttonVariants({})}>
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <main id="main">
        <section className="mx-auto max-w-6xl px-4 pt-14 sm:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-sm font-medium text-brand-700">For AIOU education agents</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
              Every admission, fee and payment in one place
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg text-neutral-700">
              Enrol students, record fees year by year, take part payments, print vouchers and see
              what needs your attention today. Built for the owner and the assistants of one agency.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link href="/login" className={buttonVariants({ size: "lg" })}>
                Sign in
              </Link>
              <a href="#features" className={buttonVariants({ size: "lg", variant: "outline" })}>
                See what it does
              </a>
            </div>
            <p className="mt-4 text-sm text-neutral-600">Accounts are created by the owner. There is no public sign-up.</p>
          </div>
          <div className="mt-12 rounded-xl border border-neutral-200 bg-card p-2 shadow-card sm:mt-16 sm:p-3">
            <MockImage
              file="hero-dashboard.png"
              width={1600}
              height={1000}
              alt="Screenshot of the AIOU Desk dashboard: totals for all months across the top, a month-by-month table, and a needs-attention list on the right."
            />
          </div>
        </section>

        <section aria-label="Built for AIOU" className="mx-auto mt-16 grid max-w-6xl items-center gap-8 px-4 sm:mt-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-14">
          <div>
            <AiouLogo height={48} />
            <h2 className="mt-5 text-2xl font-semibold tracking-tight sm:text-3xl">Made around how AIOU admissions really work</h2>
            <p className="mt-3 text-neutral-700">
              Semesters and sessions, objections from the university, fees entered a year at a time,
              and students who pay in parts. The desk keeps all of it straight.
            </p>
          </div>
          <MockImage
            file="campus.jpg"
            width={1600}
            height={900}
            alt="Photo of the Allama Iqbal Open University campus main building, taken in daylight from the front."
          />
        </section>

        <section id="features" className="border-t border-neutral-200 bg-card">
          <div className="mx-auto max-w-6xl space-y-16 px-4 py-16 sm:space-y-24 sm:py-24">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">What it does</h2>
              <p className="mt-3 text-neutral-700">
                The pictures below are samples built from the real screens, with made-up names.
              </p>
            </div>
            {FEATURES.map((feature, index) => (
              <div
                key={feature.id}
                id={feature.id}
                className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14"
              >
                <div className={index % 2 === 1 ? "lg:order-2" : ""}>
                  <h3 className="text-xl font-semibold tracking-tight">{feature.title}</h3>
                  <p className="mt-3 max-w-lg text-neutral-700">{feature.text}</p>
                </div>
                <div className={index % 2 === 1 ? "lg:order-1" : ""}>{feature.demo}</div>
              </div>
            ))}
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">How it works</h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="border-t border-neutral-300 pt-4">
                <p className="font-mono text-sm text-neutral-600">{String(index + 1).padStart(2, "0")}</p>
                <h3 className="mt-2 text-base font-semibold">{step.title}</h3>
                <p className="mt-1 text-sm text-neutral-700">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-t border-neutral-200 bg-card">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-12">
            <h2 className="text-xl font-semibold tracking-tight">Ready to open the desk?</h2>
            <Link href="/login" className={buttonVariants({ size: "lg" })}>
              Sign in
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-neutral-200 px-4 py-6 text-center text-sm text-neutral-600">
        AIOU Desk. For the staff of one agency.
      </footer>
    </div>
  );
}
