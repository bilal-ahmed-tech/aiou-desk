import type { Metadata } from "next";
import { EnrolmentWizard } from "@/components/enrolment/wizard";
import { requireActiveUser } from "@/lib/auth";
import { todayInPakistan } from "@/lib/format";
import { currentSession, listSessions } from "@/lib/sessions";

export const metadata: Metadata = { title: "New enrolment" };

export default async function NewEnrolmentPage() {
  const user = await requireActiveUser();

  // Worked out here, on the server, so the form and the server agree on what "now" is.
  const now = new Date();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">New enrolment</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Add a student and their admission. Nothing is saved until the last step.
        </p>
      </header>
      <EnrolmentWizard
        role={user.role}
        sessions={listSessions({ back: 2, ahead: 3, now })}
        currentSession={currentSession(now).code}
        today={todayInPakistan(now)}
      />
    </div>
  );
}
