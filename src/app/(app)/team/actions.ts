"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ userId: z.uuid(), active: z.boolean() });

/** Owner only. Turns a team member's access on or off. The owner cannot lock themselves out. */
export async function setMemberActive(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can change the team." });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: "Check the request." });
  if (parsed.data.userId === user.id) {
    return fail({ code: "P0001", message: "You cannot turn off your own access." });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({ is_active: parsed.data.active })
    .eq("id", parsed.data.userId)
    .eq("role", "assistant")
    .select("id");
  if (error) return fail(error);
  if (data.length === 0) return fail({ code: "P0001", message: "That team member could not be found." });

  revalidatePath("/team");
  return ok(undefined);
}
