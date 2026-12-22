import { friendlyError } from "@/lib/errors";
import { formatPhone, resolveWhatsapp } from "@/lib/identity";
import { createClient } from "@/lib/supabase/server";
import { cleanSearch } from "@/lib/students";

/**
 * What the printed admission form shows. These four fields are the whole list on purpose:
 * no fees, notes, CNIC, passwords or status. Optional ones are empty text, never missing.
 */
export interface AdmissionForm {
  name: string;
  phone: string;
  whatsapp: string;
  email: string;
}

export interface FormStudent {
  full_name: string;
  phone: string;
  whatsapp_mode: "same_as_phone" | "different" | "none";
  whatsapp_number: string | null;
  email: string | null;
}

export function buildAdmissionForm(student: FormStudent): AdmissionForm {
  const whatsapp = resolveWhatsapp(student.whatsapp_mode, student.phone, student.whatsapp_number);
  return {
    name: student.full_name.trim(),
    phone: student.phone ? formatPhone(student.phone) : "",
    whatsapp: whatsapp ? formatPhone(whatsapp) : "",
    email: student.email?.trim() ?? "",
  };
}

export interface FormChoice {
  admissionId: string;
  studentName: string;
  programmeName: string;
}

export type ChoicesResult = { ok: true; rows: FormChoice[] } | { ok: false; error: string };

const MAX_CHOICES = 10;
const FIELDS = "full_name, phone, whatsapp_mode, whatsapp_number, email";

/** Finds admissions by the student's name or phone, newest first, for the picker. */
export async function findFormChoices(query: string): Promise<ChoicesResult> {
  const supabase = await createClient();
  const q = cleanSearch(query);
  let request = supabase
    .from("admissions")
    .select("id, programme_name, students!inner(full_name, phone)")
    .order("created_at", { ascending: false })
    .limit(MAX_CHOICES);
  if (q !== "") {
    const digits = q.replace(/\D/g, "");
    request =
      digits.length >= 3 && digits.length === q.replace(/[ -]/g, "").length
        ? request.ilike("students.phone", `%${digits}%`)
        : request.ilike("students.full_name", `%${q}%`);
  }
  const { data, error } = await request;
  if (error) return { ok: false, error: friendlyError(error).message };
  return {
    ok: true,
    rows: data.map((a) => ({
      admissionId: a.id,
      studentName: a.students.full_name,
      programmeName: a.programme_name,
    })),
  };
}

export type FormResult = { ok: true; form: AdmissionForm } | { ok: false; error: string };

export async function loadAdmissionForm(admissionId: string): Promise<FormResult> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("admissions")
    .select(`id, students(${FIELDS})`)
    .eq("id", admissionId)
    .maybeSingle();
  if (error) return { ok: false, error: friendlyError(error).message };
  if (data === null) return { ok: false, error: "That admission was not found." };
  return { ok: true, form: buildAdmissionForm(data.students) };
}
