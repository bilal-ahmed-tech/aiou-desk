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
    span: "lg:col-span-4",
    title: "One dashboard for every month",
    text: "Open the desk and see the whole picture first: what came in, what is still to collect and what needs you today. Pick a month only when you want to narrow it down.",
    demo: <HeroDemo />,
  },
  {
    id: "enrol",
    span: "lg:col-span-2",
    title: "Enrol a student in one pass",
    text: "Enter the student, the programme and the first year's fee. The student and the admission are created together, and a student who is already saved is found by CNIC instead of being entered twice.",
    demo: <EnrolDemo />,
  },
  {
    id: "fees",
    span: "lg:col-span-3",
    title: "Fees one year at a time",
    text: "A student comes for Matric and pays for one year. You enter that year only. When the next year is due, the dashboard reminds you, and you add it when the student comes back.",
    demo: <FeesDemo />,
  },
  {
    id: "payments",
    span: "lg:col-span-3",
    title: "Payments and balances that add up",
    text: "Record each payment with its method and date. It fills the oldest unpaid fee first, keeps any extra as credit, and the balance is always worked out for you. A payment is never deleted, only voided with a reason.",
    demo: <PaymentsDemo />,
  },
  {
    id: "voucher",
    span: "lg:col-span-3",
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
    span: "lg:col-span-3",
    title: "Owner and assistant, kept apart",
    text: "Assistants can enrol, record payments and follow up. The AIOU fee, the commission and the net are never sent to their screen, and only the owner can give a discount. The database enforces this, not just the page.",
    demo: <RolesDemo />,
  },
] as const;

const FACTS = [
  { big: "13 digits", text: "CNIC checked as it is typed, never longer" },
  { big: "One year", text: "of fees at a time, the next when it is due" },
  { big: "Never deleted", text: "a payment is voided with a reason, and kept" },
  { big: "Two roles", text: "owner and assistant, enforced by the database" },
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
            <ThemeToggle />
            <Link href="/login" className={buttonVariants({})}>
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <main id="main">
        {/* ── Hero ─────────────────────────────────────────────────── */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-14 sm:pt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-14">
          <Reveal className="min-w-0">
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
              For AIOU education agents
            </p>
            <h1 className="mt-5 text-4xl leading-[1.08] font-semibold tracking-tight text-balance sm:text-5xl">
              Every admission, fee and payment on one desk.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Enrol a student in about a minute, collect fees in parts, print a voucher you
              control, and open a dashboard that tells you what needs you today.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/login" className={buttonVariants({ size: "lg" })}>
                Sign in
              </Link>
              <a href="#features" className={buttonVariants({ size: "lg", variant: "outline" })}>
                See what it does
              </a>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              Accounts are created by the owner. There is no public sign-up.
            </p>
          </Reveal>
          <Reveal delay={150} className="min-w-0">
            <ProductShot>
              <HeroDemo />
            </ProductShot>
          </Reveal>
        </section>

        {/* ── Facts ────────────────────────────────────────────────── */}
        <section aria-label="What the desk guarantees" className="mx-auto mt-16 max-w-6xl px-4 sm:mt-24">
          <Reveal>
            <dl className="grid divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
              {FACTS.map((fact) => (
                <div key={fact.big} className="p-6">
                  <dt className="text-xl font-semibold tracking-tight">{fact.big}</dt>
                  <dd className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {fact.text}
                  </dd>
                </div>
              ))}
            </dl>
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
            <div className="mt-10 grid gap-4 sm:mt-14 lg:grid-cols-6">
              {FEATURES.map((feature, index) => (
                <Reveal
                  key={feature.id}
                  id={feature.id}
                  delay={(index % 3) * 100}
                  className={`${feature.span} scroll-mt-20`}
                >
                  <article className="flex h-full flex-col rounded-2xl border border-border bg-background p-5 transition-colors duration-200 hover:border-primary/40 sm:p-6">
                    <h3 className="text-lg font-semibold tracking-tight">{feature.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {feature.text}
                    </p>
                    <div className="mt-5 min-w-0 flex-1 rounded-xl bg-muted/50 p-2 sm:p-3">
                      {feature.demo}
                    </div>
                  </article>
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
