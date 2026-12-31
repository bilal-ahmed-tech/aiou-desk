import { Block } from "@/components/skeletons";
import { buttonVariants } from "@/components/ui/button";
import { FileDown, MessageCircle, Phone, Plus } from "lucide-react";

const TABS = ["Information", "Admissions", "Payments", "Education", "Documents"];

function Card({ title, labels }: { title: string; labels: string[] }) {
  return (
    <section className="rounded-xl border border-border bg-card">
      <h2 className="border-b border-border px-4 py-2.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {title}
      </h2>
      <dl className="divide-y divide-border px-4">
        {labels.map((label) => (
          <div key={label} className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-3 py-2.5 text-sm sm:grid-cols-[9rem_minmax(0,1fr)]">
            <dt className="text-muted-foreground">{label}</dt>
            <dd>
              <Block className="h-4 w-40 max-w-full" />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** A student's page while it loads: the real buttons, tab names and card titles, grey where the details go. */
export function StudentSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading student">
      <header aria-hidden="true" className="rounded-xl border border-border bg-card p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <Block className="size-14 shrink-0 rounded-full sm:size-16" />
            <div className="space-y-2">
              <Block className="h-6 w-48" />
              <Block className="h-4 w-36" />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={buttonVariants()}>
              <MessageCircle aria-hidden="true" />
              WhatsApp
            </span>
            <span className={buttonVariants({ variant: "outline" })}>
              <Phone aria-hidden="true" />
              Call
            </span>
            <span className={buttonVariants({ variant: "outline" })}>
              <Plus aria-hidden="true" />
              New programme
            </span>
            <span className={buttonVariants({ variant: "outline" })}>Edit details</span>
            <span className={`${buttonVariants({ variant: "outline" })} hidden group-data-[role=owner]/shell:inline-flex`}>
              <FileDown aria-hidden="true" />
              Download data
            </span>
          </div>
        </div>
        <nav className="relative -mb-4 mt-5 flex gap-0.5 overflow-x-auto scroll-x snap-strip sm:-mb-6 sm:gap-1 md:gap-0 lg:gap-1">
          {TABS.map((label, i) => (
            <span
              key={label}
              className={`-mb-px shrink-0 border-b-2 px-1.5 py-3 text-center text-[13px] font-medium sm:px-3 sm:text-sm md:px-1 md:text-[13px] lg:px-3 lg:text-sm ${
                i === 0 ? "border-primary text-foreground" : "border-transparent text-muted-foreground"
              }`}
            >
              {label}
            </span>
          ))}
        </nav>
      </header>
      <div aria-hidden="true" className="grid gap-4 xl:grid-cols-2">
        <Card title="Identity" labels={["Full name", "Father", "CNIC"]} />
        <Card title="Contact" labels={["Phone", "WhatsApp", "Email"]} />
        <Card title="Where they live" labels={["Area", "Address"]} />
        <Card title="Referral and notes" labels={["Referred by", "Notes"]} />
      </div>
    </div>
  );
}
