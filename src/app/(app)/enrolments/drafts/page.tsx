import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { DeleteDraftButton } from "@/components/enrolment/delete-draft-button";
import { Block } from "@/components/skeletons";
import { buttonVariants } from "@/components/ui/button";
import { requireActiveUser } from "@/lib/auth";
import { listDrafts } from "@/lib/draft-queries";
import { MAX_DRAFTS_PER_PERSON, STEP_NAMES } from "@/lib/drafts";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { formatDateTime } from "@/lib/format";
import { EmptyState } from "@/components/empty-state";

export const metadata: Metadata = { title: "Enrolment drafts" };


export default async function DraftsPage() {
  await requireActiveUser();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Enrolment drafts"
        description={<>Unfinished enrolments that only you can see. A draft is kept for 30 days after you last change it. You can
            keep up to {MAX_DRAFTS_PER_PERSON}.</>}
        actions={
          <Link href="/enrolments/new" className={buttonVariants({})}>
            <Plus aria-hidden="true" />
            New enrolment
          </Link>
        }
        align="start"
        wide
      />

      <Suspense fallback={<Block className="h-40 rounded-xl" />}>
        <DraftList />
      </Suspense>
    </div>
  );
}

async function DraftList() {
  const drafts = await listDrafts();
  return (
    <>
      {drafts.length === 0 ? (
        <EmptyState layout="note" title="No drafts. When you start an enrolment and leave it unfinished, it shows up here." />
      ) : (
        <Card as="ul" divided>
          {drafts.map((draft) => (
            <li key={draft.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate font-medium">{draft.title}</p>
                <p className="text-sm text-muted-foreground">
                  On step {draft.step + 1} of 4 ({STEP_NAMES[draft.step] ?? "Student"})
                  {draft.studentId ? " · New programme for a saved student" : ""} · Changed{" "}
                  {formatDateTime(draft.updatedAt)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/enrolments/new?draft=${draft.id}`}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  Continue
                  <span className="sr-only"> the draft for {draft.title}</span>
                </Link>
                <DeleteDraftButton id={draft.id} title={draft.title} />
              </div>
            </li>
          ))}
        </Card>
      )}
    </>
  );
}
