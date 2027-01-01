import { Block } from "@/components/skeletons";
import { buttonVariants } from "@/components/ui/button";
import { FileDown, MessageCircle, Phone, Plus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { DetailCard, DetailRow } from "@/components/ui/detail-list";

const TABS = ["Information", "Admissions", "Payments", "Education", "Documents"];

function InfoSkeleton({ title, labels }: { title: string; labels: string[] }) {
  return (
    <DetailCard title={title}>
      {labels.map((label) => (
        <DetailRow key={label} label={label} className="items-center">
          <Block className="h-4 w-40 max-w-full" />
        </DetailRow>
      ))}
    </DetailCard>
  );
}

/** A student's page while it loads: the real buttons, tab names and card titles, grey where the details go. */
export function StudentSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading student">
      <Card as="header" padding="lg" aria-hidden="true">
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
              className={`-mb-px shrink-0 px-1.5 py-3 text-center text-[13px] font-medium sm:px-3 sm:text-sm md:px-1 md:text-[13px] lg:px-3 lg:text-sm ${
                i === 0 ? "text-foreground shadow-[inset_0_-2px_0_var(--primary)]" : "text-muted-foreground"
              }`}
            >
              {label}
            </span>
          ))}
        </nav>
      </Card>
      <div aria-hidden="true" className="grid gap-4 xl:grid-cols-2">
        <InfoSkeleton title="Identity" labels={["Full name", "Father", "CNIC"]} />
        <InfoSkeleton title="Contact" labels={["Phone", "WhatsApp", "Email"]} />
        <InfoSkeleton title="Where they live" labels={["Area", "Address"]} />
        <InfoSkeleton title="Referral and notes" labels={["Referred by", "Notes"]} />
      </div>
    </div>
  );
}
