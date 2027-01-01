import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { NextYearForm } from "@/components/admission/next-year-form";
import { requireActiveUser } from "@/lib/auth";
import { formatSession, semesterSessions } from "@/lib/sessions";
import { createClient } from "@/lib/supabase/server";
import { InlineError } from "@/components/ui/alert";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Add next year" };

export default async function NextYearPage({ params }: { params: Promise<{ id: string }> }) {
  const [user, { id }] = await Promise.all([requireActiveUser(), params]);
  if (!z.uuid().safeParse(id).success) notFound();

  const supabase = await createClient();
  const [admission, items] = await Promise.all([
    supabase
      .from("admissions")
      .select("id, programme_name, start_session, semester_count, terms_per_year, status, students(full_name)")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("fee_items")
      .select("id, semester_number, student_fee")
      .eq("admission_id", id)
      .eq("kind", "semester")
      .order("semester_number", { ascending: true }),
  ]);

  if (admission.error || items.error) {
    return (
      <InlineError>
        This admission could not be loaded. Try again.
      </InlineError>
    );
  }
  if (admission.data === null) notFound();

  const rows = items.data;
  const done = rows.reduce((max, row) => Math.max(max, row.semester_number ?? 0), 0);
  const remaining = admission.data.semester_count - done;
  const terms = admission.data.terms_per_year === 1 ? 1 : 2;
  const count = Math.min(terms, Math.max(remaining, 0));
  const sessions = semesterSessions(admission.data.start_session, done + count, 2 / terms).slice(done);
  const studentName = admission.data.students.full_name;

  // The latest fees on file are the starting point for the next year.
  const previous = rows.slice(-terms).map((row) => row.student_fee);
  let previousAiou: (number | null)[] = [];
  if (user.role === "owner") {
    const ids = rows.slice(-terms).map((row) => row.id);
    const costs = await supabase.from("semester_costs").select("fee_item_id, aiou_fee").in("fee_item_id", ids);
    previousAiou = rows
      .slice(-terms)
      .map((row) => costs.data?.find((cost) => cost.fee_item_id === row.id)?.aiou_fee ?? null);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        back={{ href: `/admissions/${admission.data.id}`, label: "Back to the admission" }}
        title="Add next year"
        description={`${studentName}, ${admission.data.programme_name}, started ${formatSession(admission.data.start_session)}.`}
      />

      {admission.data.status === "cancelled" ? (
        <InlineError>
          This admission is cancelled, so no fees can be added.
        </InlineError>
      ) : count === 0 ? (
        <p className="text-sm text-muted-foreground">
          Every year of this programme already has its fees. There is nothing to add.
        </p>
      ) : (
        <NextYearForm
          role={user.role}
          admissionId={admission.data.id}
          firstSemester={done + 1}
          terms={terms}
          labels={sessions.map((session) => session.label)}
          previousStudent={previous.map(String)}
          previousAiou={previousAiou.map((fee) => (fee === null ? "" : String(fee)))}
          semestersLeftAfter={remaining - count}
        />
      )}
    </div>
  );
}
