import type { Metadata } from "next";
import Link from "next/link";
import { CalendarClock, FileWarning, GraduationCap, Wallet } from "lucide-react";
import { EnrolDemo } from "@/components/landing/enrol-demo";
import { FeesDemo } from "@/components/landing/fees-demo";
import { HeroDemo } from "@/components/landing/hero-demo";
import { MockImage } from "@/components/media/mock-image";
import { AiouLogo } from "@/components/brand/aiou-logo";
import { PaymentsDemo } from "@/components/landing/payments-demo";
import { Reveal } from "@/components/landing/reveal";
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
  {
    title: "Enrol",
    text: "Add the student and their first year's fee. The admission is created in one pass, with no duplicate CNICs.",
  },
  {
    title: "Follow up",
    text: "The dashboard lists balances, AIOU objections and next-year fees that are coming due.",
  },
  {
    title: "Get paid",
    text: "Record part payments, print the voucher, and confirm the admission once the fee is settled.",
  },
] as const;

const AIOU_FIT = [
  { Icon: GraduationCap, label: "Semesters and sessions" },
  { Icon: FileWarning, label: "Objections and re-admission" },
  { Icon: CalendarClock, label: "Fees entered a year at a time" },
  { Icon: Wallet, label: "Part payments and credit" },
] as const;

/** A screenshot slot inside a browser-chrome frame. */
function ProductShot({ children }: { children: React.ReactNode }) {
  return (
    <figure className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
      <div className="flex items-center gap-3 border-b border-border bg-muted/60 px-4 py-2.5">
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="size-2.5 rounded-full bg-neutral-300" />
          <span className="size-2.5 rounded-full bg-neutral-300" />
          <span className="size-2.5 rounded-full bg-neutral-300" />
        </span>
        <span className="ml-auto rounded-md border border-border bg-background px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
          AIOU Desk
        </span>
      </div>
      <div className="p-2 sm:p-3">{children}</div>
    </figure>
  );
}

/** What a signed-out visitor sees at the address "/". */
export default function WelcomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:shadow-card"
      >
        Skip to the content
      </a>

      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/70">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
          <Link href="/" className="flex items-center gap-2.5">
            <AiouLogo height={26} className="shrink-0" />
            <span className="text-[15px] font-semibold tracking-tight">AIOU Desk</span>
          </Link>
          <nav
            aria-label="Page"
            className="hidden items-center gap-6 text-sm text-muted-foreground md:flex"
          >
            <a href="#features" className="transition-colors duration-150 hover:text-foreground">
              Features
            </a>
            <a href="#how" className="transition-colors duration-150 hover:text-foreground">
              How it works
            </a>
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
        {/* ── Hero ─────────────────────────────────────────────────── */}
        <section className="mx-auto max-w-6xl px-4 pt-16 sm:pt-24">
          <Reveal className="mx-auto max-w-3xl text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
              For AIOU education agents
            </p>
            <h1 className="mt-6 text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Enrol. Collect. Voucher. Get paid.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              AIOU Desk runs the whole agency from one screen — students, year-by-year fees,
              part payments, printable vouchers and a dashboard that shows what needs you today.
              Built for the owner and the assistants.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Link href="/login" className={buttonVariants({ size: "lg" })}>
                Sign in
              </Link>
              <a href="#features" className={buttonVariants({ size: "lg", variant: "outline" })}>
                See what it does
              </a>
            </div>
            <p className="mt-5 text-sm text-muted-foreground">
              Accounts are created by the owner. There is no public sign-up.
            </p>
          </Reveal>
          <Reveal delay={150} className="mx-auto mt-14 max-w-5xl sm:mt-20">
            <div className="transition-transform duration-300 ease-out motion-safe:hover:-translate-y-1">
              <ProductShot>
                <MockImage
                  file="hero-dashboard.png"
                  width={1600}
                  height={1000}
                  alt="Screenshot of the AIOU Desk dashboard: totals for all months across the top, a month-by-month table, and a needs-attention list on the right."
                />
              </ProductShot>
            </div>
          </Reveal>
        </section>

        {/* ── Built for AIOU ───────────────────────────────────────── */}
        <section
          aria-label="Built for AIOU"
          className="mx-auto mt-20 grid max-w-6xl items-center gap-10 px-4 sm:mt-28 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-16"
        >
          <Reveal className="min-w-0">
            <AiouLogo height={44} />
            <h2 className="mt-6 text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
              Made around how AIOU admissions really work
            </h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Semesters and sessions, objections from the university, fees entered a year at a
              time, and students who pay in parts. The desk keeps all of it straight.
            </p>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {AIOU_FIT.map(({ Icon, label }) => (
                <li key={label} className="flex items-center gap-3 text-sm">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card text-muted-foreground">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={120} className="min-w-0">
            <div className="transition-transform duration-300 ease-out motion-safe:hover:-translate-y-1">
              <ProductShot>
                <MockImage
                  file="campus.jpg"
                  width={1600}
                  height={900}
                  alt="Photo of the Allama Iqbal Open University campus main building, taken in daylight from the front."
                />
              </ProductShot>
            </div>
          </Reveal>
        </section>

        {/* ── Features ─────────────────────────────────────────────── */}
        <section
          id="features"
          className="mt-20 scroll-mt-14 border-y border-border bg-card sm:mt-28"
        >
          <div className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
            <Reveal className="max-w-2xl">
              <p className="text-sm font-medium text-primary">What it does</p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
                Every part of the desk, working together
              </h2>
              <p className="mt-4 leading-relaxed text-muted-foreground">
                The pictures below are samples built from the real screens, with made-up names.
              </p>
            </Reveal>
            <div className="mt-12 sm:mt-16">
              {FEATURES.map((feature, index) => (
                <Reveal
                  key={feature.id}
                  id={feature.id}
                  delay={(index % 2) * 120}
                  className="grid scroll-mt-20 gap-8 border-t border-border py-14 first:border-t-0 first:pt-0 sm:py-20 lg:grid-cols-12 lg:gap-12"
                >
                  <div className="lg:col-span-5">
                    <p className="font-mono text-sm tabular-nums text-muted-foreground">
                      {String(index + 1).padStart(2, "0")}
                    </p>
                    <h3 className="mt-3 text-xl font-semibold tracking-tight sm:text-2xl">
                      {feature.title}
                    </h3>
                    <p className="mt-4 max-w-md leading-relaxed text-muted-foreground">
                      {feature.text}
                    </p>
                  </div>
                  <div className="min-w-0 transition-transform duration-300 ease-out motion-safe:hover:-translate-y-1 lg:col-span-7">
                    {feature.demo}
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ── How it works ─────────────────────────────────────────── */}
        <section id="how" className="mx-auto max-w-6xl scroll-mt-6 px-4 py-16 sm:py-24">
          <Reveal className="max-w-2xl">
            <p className="text-sm font-medium text-primary">How it works</p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
              A student comes once. The desk remembers the rest.
            </h2>
          </Reveal>
          <Reveal delay={120}>
            <ol className="mt-10 grid gap-4 sm:grid-cols-3 sm:gap-6">
              {STEPS.map((step, index) => (
                <li
                  key={step.title}
                  className="rounded-lg border border-border bg-card p-6 transition-transform duration-300 ease-out motion-safe:hover:-translate-y-1"
                >
                  <p className="font-mono text-sm font-medium tabular-nums text-primary">
                    {String(index + 1).padStart(2, "0")}
                  </p>
                  <h3 className="mt-4 text-base font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {step.text}
                  </p>
                </li>
              ))}
            </ol>
          </Reveal>
        </section>

        {/* ── Final CTA ────────────────────────────────────────────── */}
        <section className="border-t border-border bg-card">
          <Reveal className="mx-auto max-w-6xl px-4 py-16 text-center sm:py-24">
            <h2 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
              Ready to open the desk?
            </h2>
            <p className="mx-auto mt-4 max-w-xl leading-relaxed text-muted-foreground">
              Sign in to pick up where you left off — or ask the owner for an account.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link href="/login" className={buttonVariants({ size: "lg" })}>
                Sign in
              </Link>
              <a href="#how" className={buttonVariants({ size: "lg", variant: "outline" })}>
                How it works
              </a>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-border px-4 py-6 text-center text-sm text-muted-foreground">
        AIOU Desk. For the staff of one agency.
      </footer>
    </div>
  );
}
