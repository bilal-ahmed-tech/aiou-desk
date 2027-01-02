import type { Metadata } from "next";
import dynamic from "next/dynamic";
import Link from "next/link";
import { HeroDemo } from "@/components/landing/hero-demo";
import { MockImage } from "@/components/media/mock-image";
import { PublicHeader } from "@/components/public/public-header";
import { JsonLd } from "@/components/seo/json-ld";
import { buttonVariants } from "@/components/ui/button";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";
import { LandingAnimations } from "./landing-client";

// The demos under the first screen are split into their own scripts, so the top of the page is ready sooner. They
// are still drawn on the server, so the page reads the same with scripts off.
const EnrolDemo = dynamic(() => import("@/components/landing/enrol-demo").then((m) => m.EnrolDemo));
const FeesDemo = dynamic(() => import("@/components/landing/fees-demo").then((m) => m.FeesDemo));
const PaymentsDemo = dynamic(() => import("@/components/landing/payments-demo").then((m) => m.PaymentsDemo));
const RolesDemo = dynamic(() => import("@/components/landing/roles-demo").then((m) => m.RolesDemo));

export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME}: admissions, fees and payments for AIOU agents` },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
  // A page's openGraph replaces the layout's whole openGraph, so the shared fields are repeated here.
  openGraph: {
    url: "/",
    type: "website",
    siteName: SITE_NAME,
    locale: "en_PK",
    title: `${SITE_NAME}: admissions, fees and payments for AIOU agents`,
    description: SITE_DESCRIPTION,
  },
};

/** Tells search engines what the product is, so the result can show its name and what it does. */
const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: SITE_NAME,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Any device with a web browser",
  description: SITE_DESCRIPTION,
  inLanguage: "en",
};

const FEATURES = [
  {
    id: "enrol",
    title: "Enrol a student in one pass",
    text: "Enter the student, the programme and the fees, for the first year or the whole programme. The student and the admission are created together, and a student who is already saved is found by CNIC instead of being entered twice.",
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
    text: "Record each payment with its method and date. It fills the oldest unpaid fee first and keeps any extra as credit. A payment is never deleted, only cancelled, with a reason.",
    demo: <PaymentsDemo />,
  },
  {
    id: "voucher",
    title: "A voucher you control",
    text: "Print a fee voucher with the AIOU logo and tick exactly what should appear: the fees, the pending amount, each payment and the semester it paid, and a Paid to line. Nothing prints that you did not choose.",
    demo: (
      <div className="overflow-hidden rounded-lg border border-border">
        <MockImage
          file="feature-voucher.png"
          width={876}
          height={1200}
          alt="Screenshot of the printable fee voucher: the AIOU logo at the top, a table of fees with paid and remaining amounts, and a Paid to line at the bottom."
        />
      </div>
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
    text: "Add the student and their fees. The admission is created in one pass, with no duplicate CNICs.",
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

/** The public home page, open to everyone at "/". */
export default function HomePage() {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <JsonLd data={STRUCTURED_DATA} />
      <PublicHeader current="home" />
      <LandingAnimations />

      <main id="main">
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-12 sm:pt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-14">
          <div className="min-w-0">
            <h1 className="text-4xl leading-[1.1] font-semibold tracking-tight text-balance sm:text-5xl fade-in-up">
              Every admission, fee and payment on one desk.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg fade-in-up" style={{ animationDelay: "50ms" }}>
              Enrol a student in about a minute, collect fees in parts, print a voucher you control, and open a
              dashboard that tells you what needs you today. It opens on all months together, and you pick a month only to narrow it down.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 fade-in-up" style={{ animationDelay: "100ms" }}>
              <Link href="/login" className={buttonVariants({ size: "lg" })}>
                Sign in
              </Link>
              <Link
                href="/#features"
                className="inline-flex min-h-8 items-center text-sm font-medium text-foreground underline underline-offset-4 hover:text-primary-text"
              >
                See what it does
              </Link>
            </div>
            <p className="mt-4 text-sm text-muted-foreground fade-in-up" style={{ animationDelay: "150ms" }}>
              Accounts are created by the owner. There is no public sign-up.
            </p>
          </div>
          <div className="min-w-0 fade-in-up" style={{ animationDelay: "200ms" }}>
            <HeroDemo />
          </div>
        </section>

        <section id="features" className="mx-auto mt-24 max-w-6xl scroll-mt-14 px-4 sm:mt-32">
          <h2 className="max-w-2xl text-2xl font-semibold tracking-tight text-balance sm:text-3xl reveal-on-scroll">
            What the desk does
          </h2>
          <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground reveal-on-scroll" style={{ animationDelay: "50ms" }}>
            The pictures are samples built from the real screens, with made-up names.
          </p>
          <div className="mt-12 space-y-16 sm:space-y-24">
            {FEATURES.map((feature, index) => (
              <div
                key={feature.id}
                id={feature.id}
                className="grid scroll-mt-20 items-center gap-6 lg:grid-cols-2 lg:gap-16 reveal-on-scroll"
                style={{ animationDelay: `${100 + index * 100}ms` }}
              >
                <div className={`min-w-0 ${index % 2 === 1 ? "lg:order-2" : ""}`}>
                  <h3 className="text-xl font-semibold tracking-tight text-balance">{feature.title}</h3>
                  <p className="mt-3 max-w-prose leading-relaxed text-muted-foreground">{feature.text}</p>
                </div>
                <div className="min-w-0">{feature.demo}</div>
              </div>
            ))}
          </div>
        </section>

        <section id="how" className="mx-auto mt-24 max-w-6xl scroll-mt-14 px-4 sm:mt-32">
          <h2 className="max-w-2xl text-2xl font-semibold tracking-tight text-balance sm:text-3xl reveal-on-scroll">
            A student comes once. The desk remembers the rest.
          </h2>
          <ol className="mt-10 grid gap-8 sm:grid-cols-3 sm:gap-10">
            {STEPS.map((step, index) => (
              <li key={step.title} className="border-t border-border pt-4 reveal-on-scroll" style={{ animationDelay: `${index * 50}ms` }}>
                <p className="text-sm tabular-nums text-muted-foreground">Step {index + 1}</p>
                <h3 className="mt-2 text-base font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto mt-24 max-w-6xl px-4 sm:mt-32 reveal-on-scroll">
          <MockImage
            file="campus.jpg"
            width={1600}
            height={900}
            sizes="(min-width: 1152px) 1152px, 100vw"
            alt="Students walking across a sunlit university courtyard in front of a cream and brick building with arched windows."
          />
        </section>

        <section className="mx-auto mt-24 max-w-6xl border-t border-border px-4 py-14 sm:mt-24 sm:py-20 reveal-on-scroll">
          <h2 className="max-w-xl text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
            Sign in to open the desk
          </h2>
          <p className="mt-3 max-w-xl leading-relaxed text-muted-foreground">
            Use the account the owner gave you, or ask the owner for one.
          </p>
          <Link href="/login" className={`${buttonVariants({ size: "lg" })} mt-6`}>
            Sign in
          </Link>
        </section>
      </main>

      <footer className="border-t border-border px-4 py-6 text-sm text-muted-foreground">
        <div className="mx-auto max-w-6xl">AIOU Desk. For the staff of one agency.</div>
      </footer>
    </div>
  );
}
