import { Stepper } from "@/components/enrolment/stepper";
import { Block } from "@/components/skeletons";

const FIELDS = ["Full name", "Father's name", "CNIC or B-Form", "Phone", "WhatsApp", "Email (optional)", "Referred by (optional)", "Referral phone (optional)"];

/** The enrolment form while it loads: the real title, steps and field names, grey boxes where you type. */
export default function NewEnrolmentLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading enrolment form">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">New enrolment</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Add a student and their admission. The student and admission are saved only at the last step.
        </p>
      </header>
      <div aria-hidden="true">
        <Stepper current={0} />
      </div>
      <section aria-hidden="true" className="space-y-4 rounded-xl border border-border bg-card p-4 shadow-card sm:p-6">
        <h2 className="text-base font-semibold tracking-tight">Student</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {FIELDS.map((label) => (
            <div key={label} className="space-y-1.5">
              <p className="text-sm font-medium">{label}</p>
              <Block className="h-9 w-full" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
