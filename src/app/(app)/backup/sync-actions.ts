"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireActiveUser } from "@/lib/auth";
import { FREQUENCIES, isFrequencyAvailable, parseSheetId } from "@/lib/backup-schedule";
import { syncToSheet } from "@/lib/backup-sync";
import { limitError } from "@/lib/rate-limit";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ sheet: z.string().trim().max(300), frequency: z.enum(FREQUENCIES) });

/** Saves which Google Sheet to copy into, and how often. Owner only. */
export async function saveSyncSettings(input: unknown): Promise<ActionResult> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can change this." });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail({ code: "P0001", message: "Choose how often to copy." });

  if (!isFrequencyAvailable(parsed.data.frequency)) {
    return fail({ code: "P0001", message: "Every hour needs Vercel Pro. Choose every day instead." });
  }

  const sheetId = parsed.data.sheet === "" ? null : parseSheetId(parsed.data.sheet);
  if (parsed.data.sheet !== "" && sheetId === null) {
    return fail({ code: "P0001", message: "That is not a Google Sheets link. Paste the address of the sheet." });
  }
  if (parsed.data.frequency !== "off" && sheetId === null) {
    return fail({ code: "P0001", message: "Paste the sheet link first, or set the frequency to Off." });
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("settings")
    .update({ backup_sheet_id: sheetId, backup_frequency: parsed.data.frequency })
    .eq("id", true);
  if (error) return fail(error);
  revalidatePath("/backup");
  return ok(undefined);
}

/** Copies everything to the sheet now, using the owner's own session. */
export async function syncNow(): Promise<ActionResult<string>> {
  const user = await requireActiveUser();
  if (user.role !== "owner") return fail({ code: "42501", message: "Only the owner can copy to the sheet." });
  const wait = await limitError("syncNow", user.id);
  if (wait) return fail({ code: "P0001", message: wait });

  const supabase = await createClient();
  const { data, error } = await supabase.from("settings").select("backup_sheet_id").eq("id", true).maybeSingle();
  if (error) return fail(error);
  const sheetId = data?.backup_sheet_id;
  if (typeof sheetId !== "string") return fail({ code: "P0001", message: "Save a sheet link first." });

  let message: string;
  try {
    message = await syncToSheet(sheetId);
  } catch (e) {
    const text = e instanceof Error ? e.message : "The copy failed.";
    await supabase.from("settings").update({ backup_last_status: text, backup_last_ok: false }).eq("id", true);
    revalidatePath("/backup");
    return fail({ code: "P0001", message: text });
  }
  await supabase
    .from("settings")
    .update({ backup_last_status: message, backup_last_ok: true, backup_last_synced_at: new Date().toISOString() })
    .eq("id", true);
  revalidatePath("/backup");
  return ok(message);
}
