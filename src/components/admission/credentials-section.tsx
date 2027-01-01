import { CredentialRow } from "@/components/admission/credential-controls";
import { SectionShell } from "@/components/admission/section-shell";
import type { UserRole } from "@/data/labels";
import { createClient } from "@/lib/supabase/server";
import { InlineError } from "@/components/ui/alert";

const SYSTEMS = [
  { value: "lms", label: "LMS" },
  { value: "cms", label: "CMS" },
] as const;

/** The student's AIOU portal logins. Passwords are never sent to the page, only a "saved" note. */
export async function CredentialsSection({
  admissionId,
  studentId,
  role,
}: {
  admissionId: string;
  studentId: string;
  role: UserRole;
}) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("student_credentials")
    .select("system, username")
    .eq("student_id", studentId);

  return (
    <SectionShell id="credentials-heading" title="AIOU portal logins">
      {error ? (
        <InlineError>
          The logins could not be loaded.
        </InlineError>
      ) : (
        <ul className="divide-y divide-border">
          {SYSTEMS.map((system) => {
            const saved = data.find((row) => row.system === system.value);
            return (
              <CredentialRow
                key={system.value}
                admissionId={admissionId}
                studentId={studentId}
                system={system.value}
                systemLabel={system.label}
                saved={saved !== undefined}
                username={saved?.username ?? ""}
                canReveal={role === "owner"}
              />
            );
          })}
        </ul>
      )}
    </SectionShell>
  );
}
