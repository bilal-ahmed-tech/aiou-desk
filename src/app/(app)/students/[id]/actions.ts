"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { normalizePhone } from "@/lib/identity";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";

const schema = z
  .object({
    studentId: z.uuid(),
    version: z.number().int().min(1),
    fullName: z.string().trim().min(2, "Enter the student's name.").max(120),
    fatherName: z.string().trim().min(2, "Enter the father's name.").max(120),
    phone: z.string().trim().min(1, "Enter a phone number."),
    whatsappMode: z.enum(["same_as_phone", "different", "none"]),
    whatsappNumber: z.string().trim(),
    email: z.string().trim().max(120),
    address: z.string().trim().max(300),
    notes: z.string().trim().max(1000),
  })
  .refine((d) => d.email === "" || z.email().safeParse(d.email).success, {
    message: "Enter a valid email or leave it empty.",
  });

/** Edits a student's details. The CNIC cannot be changed here. */
export async function updateStudent(input: unknown): Promise<ActionResult> {
  await requireActiveUser();
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return fail({ code: "P0001", message: parsed.error.issues[0]?.message ?? "Check the details." });
  }
  const d = parsed.data;

  const phone = normalizePhone(d.phone);
  if (phone === null) return fail({ code: "P0001", message: "Enter a valid phone number." });
  let whatsapp: string | null = null;
  if (d.whatsappMode === "different") {
    whatsapp = normalizePhone(d.whatsappNumber);
    if (whatsapp === null) return fail({ code: "P0001", message: "Enter a valid WhatsApp number." });
  }

  const supabase = await createClient();
  // The version check stops one person's edit from silently overwriting another's.
  const { data, error } = await supabase
    .from("students")
    .update({
      full_name: d.fullName,
      father_name: d.fatherName,
      phone,
      whatsapp_mode: d.whatsappMode,
      whatsapp_number: whatsapp,
      email: d.email === "" ? null : d.email,
      address: d.address === "" ? null : d.address,
      notes: d.notes === "" ? null : d.notes,
    })
    .eq("id", d.studentId)
    .eq("version", d.version)
    .select("id");
  if (error) return fail(error);
  if (data.length === 0) {
    return fail({
      code: "P0001",
      message: "Someone else changed this student. Reload the page and try again.",
    });
  }

  revalidatePath(`/students/${d.studentId}`);
  revalidatePath("/students");
  return ok(undefined);
}
