import { CredentialRow } from "@/components/admission/credential-controls";
import type { UserRole } from "@/data/labels";
import { createClient } from "@/lib/supabase/server";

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
    <section aria-labelledby="credentials-heading" className="space-y-3">
      <h2 id="credentials-heading" className="text-sm font-semibold">
        AIOU portal logins
      </h2>
      {error ? (
        <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
          The logins could not be loaded.
        </p>
      ) : (
        <ul className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-card">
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
    </section>
  );
}
