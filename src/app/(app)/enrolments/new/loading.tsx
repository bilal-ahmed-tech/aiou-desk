import { Stepper } from "@/components/enrolment/stepper";
import { Block } from "@/components/skeletons";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { SectionHeading } from "@/components/section-heading";

const FIELDS = ["Full name", "Father's name", "CNIC or B-Form", "Phone", "WhatsApp", "Email (optional)", "Referred by (optional)", "Referral phone (optional)"];

/** The enrolment form while it loads: the real title, steps and field names, grey boxes where you type. */
export default function NewEnrolmentLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading enrolment form">
      <PageHeader
        title="New enrolment"
        description="Add a student and their admission. The student and admission are saved only at the last step."
      />
      <div aria-hidden="true">
        <Stepper current={0} />
      </div>
      <Card as="section" raised padding="lg" className="space-y-4" aria-hidden="true">
        <SectionHeading>Student</SectionHeading>
        <div className="grid gap-4 sm:grid-cols-2">
          {FIELDS.map((label) => (
            <div key={label} className="space-y-1.5">
              <p className="text-sm font-medium">{label}</p>
              <Block className="h-9 w-full" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
