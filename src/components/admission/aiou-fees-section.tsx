import { ConfirmAiouFee } from "@/components/admission/aiou-fee-controls";
import { SectionShell } from "@/components/admission/section-shell";
import { todayInPakistan } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { formatSession } from "@/lib/sessions";
import { InlineError } from "@/components/ui/alert";

/** The AIOU fee for each semester. Rendered for the owner only; assistants never receive it. */
export async function AiouFeesSection({ admissionId }: { admissionId: string }) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("fee_items")
    .select("id, description, session_code, semester_costs(aiou_fee, aiou_fee_confirmed, aiou_paid_on, aiou_challan_no, aiou_proof_path)")
    .eq("admission_id", admissionId)
    .eq("kind", "semester")
    .order("semester_number", { ascending: true });

  const today = todayInPakistan(new Date());

  return (
    <SectionShell id="aiou-heading" title="AIOU fees">
      {error ? (
        <InlineError>
          The AIOU fees could not be loaded.
        </InlineError>
      ) : (
        <ul className="divide-y divide-border">
          {data.map((item) => {
            const cost = Array.isArray(item.semester_costs) ? item.semester_costs[0] : item.semester_costs;
            return (
              <ConfirmAiouFee
                key={item.id}
                admissionId={admissionId}
                feeItemId={item.id}
                label={`${item.description}${item.session_code ? `, ${formatSession(item.session_code)}` : ""}`}
                fee={cost?.aiou_fee ?? null}
                confirmed={cost?.aiou_fee_confirmed ?? false}
                paidOn={cost?.aiou_paid_on ?? null}
                challanNo={cost?.aiou_challan_no ?? null}
                hasProof={typeof cost?.aiou_proof_path === "string" && cost.aiou_proof_path !== ""}
                today={today}
              />
            );
          })}
        </ul>
      )}
    </SectionShell>
  );
}
