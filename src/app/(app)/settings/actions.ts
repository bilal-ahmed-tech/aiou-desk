"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { normalizePhone } from "@/lib/identity";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  profileName: z.string().trim().max(80),
  teacherName: z.string().trim().max(80),
  teacherPhone: z.string().trim().max(30),
  noNewsDays: z.number().int().min(1, "Choose 1 to 365 days.").max(365, "Choose 1 to 365 days."),
  assistantCanSeeCommission: z.boolean(),
});

/** Owner only: the name used on vouchers, the "no news" reminder and what assistants may see. */
export async function saveSettings(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can change settings." });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return fail({ code: "P0001", message: parsed.error.issues[0]?.message ?? "Check the settings." });
  }
  const d = parsed.data;
  let phone = "";
  if (d.teacherPhone !== "") {
    const normal = normalizePhone(d.teacherPhone);
    if (normal === null) return fail({ code: "P0001", message: "Enter a valid phone number." });
    phone = normal;
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("settings")
    .update({
      teacher_name: d.teacherName,
      teacher_phone: phone,
      no_news_days: d.noNewsDays,
      assistant_can_see_commission: d.assistantCanSeeCommission,
    })
    .eq("id", true);
  if (error) return fail(error);

  // The owner's display name lives on their profile; RLS lets an owner
  // update their own row, and the shell reads it for the sidebar footer.
  const { error: profileError } = await supabase
    .from("profiles")
    .update({ full_name: d.profileName })
    .eq("id", user.id);
  if (profileError) return fail(profileError);

  revalidatePath("/", "layout");
  revalidatePath("/settings");
  return ok(undefined);
}
