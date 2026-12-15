import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { EnrolmentWizard } from "@/components/enrolment/wizard";
import { requireActiveUser } from "@/lib/auth";
import { listDrafts, loadDraft } from "@/lib/draft-queries";
import { todayInPakistan } from "@/lib/format";
import { currentSession, listSessions } from "@/lib/sessions";
import { getStudentHistory } from "@/lib/student-history";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "New enrolment" };

export default async function NewEnrolmentPage({
  searchParams,
}: {
  searchParams: Promise<{ student?: string | string[]; draft?: string | string[] }>;
}) {
  const [user, params] = await Promise.all([requireActiveUser(), searchParams]);

  // "?student=<id>" starts a new admission for a student who is already saved.
  const draftParam = typeof params.draft === "string" ? params.draft : null;
  const [draft, drafts] = await Promise.all([draftParam === null ? null : loadDraft(draftParam), listDrafts()]);
  const draftMissing = draftParam !== null && draft === null;

  // "?draft=<id>" continues a saved draft. If it was deleted or is not yours, the form starts blank.
  const studentId =
    draft === null && typeof params.student === "string" && z.uuid().safeParse(params.student).success
      ? params.student
      : null;
  let preselected = null;
  let history: Awaited<ReturnType<typeof getStudentHistory>> = [];
  if (draft !== null) {
    // The draft may be a new programme for a saved student: show that student's earlier admissions.
    const saved = z.object({ existing: z.object({ id: z.uuid() }).nullable() }).safeParse(draft.data);
    if (saved.success && saved.data.existing !== null) history = await getStudentHistory(saved.data.existing.id);
  }
  if (studentId !== null) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("students")
      .select("id, full_name, father_name, phone")
      .eq("id", studentId)
      .maybeSingle();
    if (data !== null) {
      preselected = { id: data.id, fullName: data.full_name, fatherName: data.father_name, phone: data.phone };
      history = await getStudentHistory(data.id);
    }
  }

  // Worked out here, on the server, so the form and the server agree on what "now" is.
  const now = new Date();

  const otherDrafts = drafts.filter((d) => d.id !== draft?.id);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{draft ? "Continue an enrolment" : "New enrolment"}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {draft
              ? "Picking up where you left off. The student and admission are saved only at the last step."
              : preselected
                ? `A new admission for ${preselected.fullName}. The student and admission are saved only at the last step.`
                : "Add a student and their admission. The student and admission are saved only at the last step."}
          </p>
        </div>
        <nav aria-label="Drafts" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          {draft ? (
            <Link href="/enrolments/new" className="inline-flex min-h-8 items-center underline underline-offset-4">
              Start another enrolment
            </Link>
          ) : null}
          {otherDrafts.length > 0 || draft ? (
            <Link href="/enrolments/drafts" className="inline-flex min-h-8 items-center underline underline-offset-4">
              {draft ? `All drafts (${drafts.length})` : `Your drafts (${drafts.length})`}
            </Link>
          ) : null}
        </nav>
      </header>
      {draftMissing ? (
        <p role="status" className="rounded-lg border border-border bg-muted/50 px-4 py-3 text-sm">
          That draft is no longer available. It may have been finished, deleted or expired. This is a new form.
        </p>
      ) : null}
      <EnrolmentWizard
        key={draft?.id ?? (studentId !== null ? `student-${studentId}` : "new")}
        role={user.role}
        sessions={listSessions({ back: 2, ahead: 3, now })}
        currentSession={currentSession(now).code}
        today={todayInPakistan(now)}
        preselected={preselected}
        initialHistory={history}
        draft={draft}
      />
    </div>
  );
}
