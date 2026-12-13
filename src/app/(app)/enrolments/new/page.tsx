import type { Metadata } from "next";
import { z } from "zod";
import { EnrolmentWizard } from "@/components/enrolment/wizard";
import { requireActiveUser } from "@/lib/auth";
import { todayInPakistan } from "@/lib/format";
import { currentSession, listSessions } from "@/lib/sessions";
import { getStudentHistory } from "@/lib/student-history";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "New enrolment" };

export default async function NewEnrolmentPage({
  searchParams,
}: {
  searchParams: Promise<{ student?: string | string[] }>;
}) {
  const [user, params] = await Promise.all([requireActiveUser(), searchParams]);

  // "?student=<id>" starts a new admission for a student who is already saved.
  const studentId = typeof params.student === "string" && z.uuid().safeParse(params.student).success ? params.student : null;
  let preselected = null;
  let history: Awaited<ReturnType<typeof getStudentHistory>> = [];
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

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">New enrolment</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {preselected
            ? `A new admission for ${preselected.fullName}. Nothing is saved until the last step.`
            : "Add a student and their admission. Nothing is saved until the last step."}
        </p>
      </header>
      <EnrolmentWizard
        role={user.role}
        sessions={listSessions({ back: 2, ahead: 3, now })}
        currentSession={currentSession(now).code}
        today={todayInPakistan(now)}
        preselected={preselected}
        initialHistory={history}
      />
    </div>
  );
}
