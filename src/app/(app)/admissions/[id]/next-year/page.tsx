import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { z } from "zod";
import { NextYearForm } from "@/components/admission/next-year-form";
import { requireActiveUser } from "@/lib/auth";
import { formatSession, semesterSessions } from "@/lib/sessions";
import { createClient } from "@/lib/supabase/server";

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
      <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
        This admission could not be loaded. Try again.
      </p>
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
      <header>
        <Link
          href={`/admissions/${admission.data.id}`}
          className="inline-flex min-h-8 items-center gap-1.5 text-sm text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="size-3.5" />
          Back to the admission
        </Link>
        <h1 className="mt-2 text-xl font-semibold tracking-tight">Add next year</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {studentName}, {admission.data.programme_name}, started {formatSession(admission.data.start_session)}.
        </p>
      </header>

      {admission.data.status === "cancelled" ? (
        <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
          This admission is cancelled, so no fees can be added.
        </p>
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
