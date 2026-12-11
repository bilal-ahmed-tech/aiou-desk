"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDistrict } from "@/data/districts";
import { requireActiveUser } from "@/lib/auth";
import { isValidCnic, normalizeCnic, normalizePhone } from "@/lib/identity";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";

const schema = z
  .object({
    studentId: z.uuid(),
    /** Only the owner's value is used; anyone else's is refused. */
    cnic: z.string().trim().max(15).optional(),
    version: z.number().int().min(1),
    fullName: z.string().trim().min(2, "Enter the student's name.").max(120),
    fatherName: z.string().trim().min(2, "Enter the father's name.").max(120),
    phone: z.string().trim().min(1, "Enter a phone number."),
    whatsappMode: z.enum(["same_as_phone", "different", "none"]),
    whatsappNumber: z.string().trim(),
    email: z.string().trim().max(120),
    provinceCode: z.string().trim().max(60),
    districtCode: z
      .string()
      .trim()
      .min(1, "Choose the district.")
      .max(60)
      .refine((code) => getDistrict(code) !== undefined, "Choose a district from the list."),
    tehsil: z.string().trim().min(1, "Enter the tehsil or town.").max(120),
    address: z.string().trim().min(1, "Enter the address.").max(300),
    notes: z.string().trim().max(1000),
    referralName: z.string().trim().max(120),
    referralPhone: z.string().trim().max(30),
  })
  .refine((d) => d.email === "" || z.email().safeParse(d.email).success, {
    message: "Enter a valid email or leave it empty.",
  });

/** Edits a student's details. Only the owner may change the CNIC; the database enforces it too. */
export async function updateStudent(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return fail({ code: "P0001", message: parsed.error.issues[0]?.message ?? "Check the details." });
  }
  const d = parsed.data;

  let cnic: string | null = null;
  if (d.cnic !== undefined && d.cnic !== "") {
    if (user.role !== "owner") {
      return fail({ code: "42501", message: "Only the owner can change a CNIC." });
    }
    if (!isValidCnic(d.cnic)) {
      return fail({ code: "P0001", message: "The CNIC or B-Form number must have 13 digits." });
    }
    cnic = normalizeCnic(d.cnic);
  }

  const phone = normalizePhone(d.phone);
  if (phone === null) return fail({ code: "P0001", message: "Enter a valid phone number." });
  let whatsapp: string | null = null;
  if (d.whatsappMode === "different") {
    whatsapp = normalizePhone(d.whatsappNumber);
    if (whatsapp === null) return fail({ code: "P0001", message: "Enter a valid WhatsApp number." });
  }
  let referralPhone: string | null = null;
  if (d.referralPhone !== "") {
    referralPhone = normalizePhone(d.referralPhone);
    if (referralPhone === null) {
      return fail({ code: "P0001", message: "Enter a valid referral phone number." });
    }
  }

  const supabase = await createClient();
  // The version check stops one person's edit from silently overwriting another's.
  const { data, error } = await supabase
    .from("students")
    .update({
      ...(cnic === null ? {} : { cnic }),
      full_name: d.fullName,
      father_name: d.fatherName,
      phone,
      whatsapp_mode: d.whatsappMode,
      whatsapp_number: whatsapp,
      email: d.email === "" ? null : d.email,
      district_code: d.districtCode,
      tehsil: d.tehsil,
      address: d.address,
      notes: d.notes === "" ? null : d.notes,
      referral_name: d.referralName === "" ? null : d.referralName,
      referral_phone: referralPhone,
    })
    .eq("id", d.studentId)
    .eq("version", d.version)
    .select("id");
  if (error?.code === "23505") {
    return fail({ code: "P0001", message: "Another student already has this CNIC." });
  }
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
