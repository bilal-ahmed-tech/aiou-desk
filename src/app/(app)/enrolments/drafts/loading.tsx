import { Plus } from "lucide-react";
import { Block } from "@/components/skeletons";
import { buttonVariants } from "@/components/ui/button";
import { MAX_DRAFTS_PER_PERSON } from "@/lib/drafts";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";

/** The drafts list while it loads: real title, words and button, grey rows. */
export default function DraftsLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading drafts">
      <PageHeader
        title="Enrolment drafts"
        description={<>Unfinished enrolments that only you can see. A draft is kept for 30 days after you last change it. You can
            keep up to {MAX_DRAFTS_PER_PERSON}.</>}
        actions={
          <span className={buttonVariants({})}>
            <Plus aria-hidden="true" />
            New enrolment
          </span>
        }
        align="start"
        wide
      />
      <Card as="ul" divided aria-hidden="true">
        {Array.from({ length: 3 }, (_, i) => (
          <li key={i} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
            <div className="space-y-1.5">
              <Block className="h-5 w-40" />
              <Block className="h-4 w-64 max-w-full" />
            </div>
            <Block className="h-8 w-40" />
          </li>
        ))}
      </Card>
    </div>
  );
}
