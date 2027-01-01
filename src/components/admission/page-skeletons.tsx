import { Block } from "@/components/skeletons";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { BackLinkSkeleton } from "@/components/back-link";
import { SectionHeading } from "@/components/section-heading";

/** Loading placeholders for the admission pages. Same pulse style as src/components/skeletons.tsx. */

function Titled({ title, children, flush = false }: { title: string; children: React.ReactNode; flush?: boolean }) {
  return (
    <section className="space-y-3">
      <SectionHeading>{title}</SectionHeading>
      <Card raised clip className={flush ? undefined : "px-4 py-3 sm:px-5"}>
        {children}
      </Card>
    </section>
  );
}

function Tile({ label, big = false, className = "" }: { label: string; big?: boolean; className?: string }) {
  return (
    <Card raised className={cn("p-4", big && "border-primary/30 bg-primary/5", className)}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <div className={`mt-1 flex items-center ${big ? "h-12" : "h-9"}`}>
        <Block className={`${big ? "h-8 w-36" : "h-6 w-28"} max-w-full`} />
      </div>
    </Card>
  );
}

const FACTS = ["Student", "Phone", "Programme", "Delivery", "Starts", "Semesters", "Status", "Form date", "AIOU student ID"];

/** Matches the admission detail page: real words and titles, grey where this admission's details go. */
export function AdmissionDetailSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading admission">
      <header aria-hidden="true" className="space-y-4">
        <BackLinkSkeleton>Back to the dashboard</BackLinkSkeleton>
        <Card raised clip>
          <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4 px-4 py-4 sm:px-5 sm:py-5">
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <Block className="h-8 w-48" />
                <Block className="h-5 w-20 rounded-full" />
              </div>
              <Block className="h-5 w-80 max-w-full" />
              <p className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">Balance due</span>
                <Block className="h-6 w-24" />
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={buttonVariants()}>Record payment</span>
              <span className={buttonVariants({ variant: "outline", size: "sm" })}>Voucher</span>
              <span className={buttonVariants({ variant: "outline", size: "sm" })}>Statement</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-border bg-muted/30 px-4 py-3 sm:px-5">
            <Block className="h-7 w-28" />
            <Block className="h-7 w-28" />
            <Block className="h-7 w-28" />
            <Block className="h-7 w-32" />
          </div>
        </Card>
      </header>
      <div aria-hidden="true" className="grid grid-cols-2 gap-3 min-[380px]:grid-cols-2 lg:grid-cols-5">
        <Tile label="Balance due" big className="col-span-2 lg:col-span-1" />
        <Tile label="Collected" />
        <Tile label="Fees due" />
        <Tile label="AIOU fees" className="hidden group-data-[role=owner]/shell:block" />
        <Tile label="Commission" className="hidden group-data-[role=owner]/shell:block" />
      </div>
      <div aria-hidden="true" className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Titled title="Admission" flush>
            <dl className="divide-y divide-border px-4 sm:px-5">
              {FACTS.map((label) => (
                <div key={label} className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-3 py-2.5 text-sm sm:grid-cols-[9rem_minmax(0,1fr)]">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd>
                    <Block className="h-4 w-40 max-w-full" />
                  </dd>
                </div>
              ))}
            </dl>
          </Titled>
          <Titled title="Documents">
            <Block className="my-2 h-24 w-full" />
          </Titled>
        </div>
        <div className="space-y-6">
          <Titled title="Fees">
            <div className="space-y-3 py-2">
              <Block className="h-20 w-full" />
              <Block className="h-20 w-full" />
            </div>
          </Titled>
          <Titled title="Payments">
            <Block className="my-2 h-24 w-full" />
          </Titled>
        </div>
      </div>
    </div>
  );
}

/** Matches the voucher, statement and receipt pages: options column beside a paper sheet. */
export function PrintPageSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]" role="status" aria-label="Loading page">
      <div className="space-y-4">
        <Block className="h-4 w-36" />
        <Block className="h-6 w-40" />
        <Block className="h-4 w-56" />
        <div className="space-y-2.5">
          <Block className="h-4 w-full" />
          <Block className="h-4 w-full" />
          <Block className="h-4 w-4/5" />
          <Block className="h-4 w-full" />
        </div>
        <Block className="h-10 w-full" />
        <div className="grid grid-cols-2 gap-2">
          <Block className="h-9" />
          <Block className="h-9" />
        </div>
      </div>
      <Block className="h-[32rem] w-full rounded-lg" />
    </div>
  );
}

/** Matches the next-year form: a heading line and rows of fee inputs. */
export function NextYearSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading page">
      <Block className="h-4 w-36" />
      <Block className="h-6 w-48" />
      <Block className="h-4 w-80 max-w-full" />
      <div className="max-w-xl space-y-4">
        <div className="space-y-2">
          <div className="grid grid-cols-[6rem_1fr] gap-3">
            <Block className="h-4" />
            <Block className="h-4" />
          </div>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="grid grid-cols-[6rem_1fr] items-center gap-3">
              <Block className="h-4 w-20" />
              <Block className="h-10 w-full" />
            </div>
          ))}
        </div>
        <Block className="h-px w-full" />
        <Block className="h-10 w-40" />
      </div>
    </div>
  );
}
