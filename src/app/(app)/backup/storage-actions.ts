"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ gb: z.number().finite().min(0.05).max(10240) });

/** Saves the size of the storage plan, in GB, so the status bar can show how much is left. Owner only. */
export async function saveStorageLimit(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can change this." });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: "Enter a size between 0.05 GB and 10240 GB." });

  const supabase = await createClient();
  const { error } = await supabase
    .from("settings")
    .update({ storage_limit_mb: Math.round(parsed.data.gb * 1024) })
    .eq("id", true);
  if (error) return fail(error);
  revalidatePath("/backup");
  revalidatePath("/dashboard");
  return ok(undefined);
}
