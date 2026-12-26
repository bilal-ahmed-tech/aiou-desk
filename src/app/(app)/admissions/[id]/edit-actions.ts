"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getProgramme } from "@/data/programmes";
import { requireActiveUser } from "@/lib/auth";
import { campusOptions, deliveryOf } from "@/lib/enrolment";
import { fail, ok, type ActionResult } from "@/lib/result";
import { parseSession } from "@/lib/sessions";
import { createClient } from "@/lib/supabase/server";

function refresh(admissionId: string) {
  revalidatePath(`/admissions/${admissionId}`);
  revalidatePath("/admissions");
  revalidatePath("/dashboard");
}

const detailsSchema = z.object({
  admissionId: z.uuid(),
  aiouStudentId: z.string().trim().max(40, "The AIOU student ID is too long."),
  submittedOn: z.union([
    z.literal(""),
    z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid date."),
  ]),
});

/** Add, change or clear the AIOU student ID and the form date. Any staff member. */
export async function updateAdmissionDetails(input: unknown): Promise<ActionResult> {
  await requireActiveUser();
  const parsed = detailsSchema.safeParse(input);
  if (!parsed.success)
    return fail({
      code: "P0001",
      message: parsed.error.issues[0]?.message ?? "Check the details.",
    });
  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("update_admission_details", {
    p_admission_id: d.admissionId,
    p_aiou_student_id: d.aiouStudentId,
    p_submitted_on: d.submittedOn === "" ? (null as unknown as string) : d.submittedOn,
  });
  if (error) return fail(error);
  refresh(d.admissionId);
  return ok(undefined);
}

const programmeSchema = z.object({
  admissionId: z.uuid(),
  programmeCode: z.string().min(1, "Choose a programme."),
  campusCode: z.string(),
  startSession: z.string(),
});

/**
 * The owner corrects the programme, campus or starting session of an admission that was entered
 * wrongly. The mode follows from the programme. Fees and payments are not changed.
 */
export async function correctProgramme(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner")
    return fail({ code: "42501", message: "Only the owner can correct the programme." });
  const parsed = programmeSchema.safeParse(input);
  if (!parsed.success)
    return fail({
      code: "P0001",
      message: parsed.error.issues[0]?.message ?? "Check the details.",
    });
  const d = parsed.data;

  const programme = getProgramme(d.programmeCode);
  if (programme === undefined)
    return fail({ code: "P0001", message: "Choose a programme from the list." });
  if (parseSession(d.startSession) === null)
    return fail({ code: "P0001", message: "Choose a starting session." });

  const mode = deliveryOf(programme);
  let campus: string | null = null;
  if (mode === "face_to_face") {
    if (!campusOptions(programme).some((c) => c.code === d.campusCode)) {
      return fail({ code: "P0001", message: "Choose a campus that offers this programme." });
    }
    campus = d.campusCode;
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("correct_admission_programme", {
    p_admission_id: d.admissionId,
    p_programme_code: programme.code,
    p_programme_name: programme.fullName,
    p_delivery_mode: mode,
    p_campus_code: campus as string,
    p_start_session: d.startSession,
  });
  if (error) return fail(error);
  refresh(d.admissionId);
  return ok(undefined);
}
