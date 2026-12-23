"use server";

import { z } from "zod";
import type { Json } from "@db/types/database.types";
import { requireActiveUser } from "@/lib/auth";
import { loadDraft } from "@/lib/draft-queries";
import { DRAFT_MAX_BYTES, SECRET_KEYS, draftBytes, draftTitle, type DraftSaveResult, type LoadedDraft } from "@/lib/drafts";
import { fail, ok, type ActionResult } from "@/lib/result";
import { createClient } from "@/lib/supabase/server";

const saveSchema = z.object({
  id: z.uuid().nullable(),
  /** The version the screen last saw. A save that quotes an old one is refused. */
  version: z.number().int().min(1).nullable(),
  studentId: z.uuid().nullable(),
  step: z.number().int().min(0).max(3),
  data: z.record(z.string(), z.unknown()),
});

/** Problems the person can fix are shown and not repeated. Anything else (network, session, server) is retried. */
function reasonFor(kind: ReturnType<typeof fail>["kind"]): "rejected" | "error" {
  return kind === "validation" || kind === "permission" || kind === "duplicate" ? "rejected" : "error";
}

const MESSAGES = {
  conflict: "This draft was changed in another tab or on another device.",
  gone: "This draft was deleted.",
  big: "This draft is too large to save. Shorten the long notes.",
  error: "The draft could not be saved just now.",
} as const;

/**
 * Saves the person's enrolment draft. Creates it when there is no id, otherwise updates it only if the
 * version still matches. Passwords and files are removed here as well, however the request was made.
 * Row security keeps every draft private to the person who made it.
 */
export async function saveDraft(input: unknown): Promise<DraftSaveResult> {
  const user = await requireActiveUser();
  void user;
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "rejected", message: MESSAGES.error };
  const { id, version, studentId, step } = parsed.data;

  const data: Record<string, unknown> = { ...parsed.data.data };
  for (const key of SECRET_KEYS) delete data[key];
  if (draftBytes(data) > DRAFT_MAX_BYTES) return { ok: false, reason: "rejected", message: MESSAGES.big };

  const supabase = await createClient();
  const title = draftTitle(data);
  // The data came through zod as plain JSON values, so it is safe to store as JSON.
  const json = data as Json;

  if (id === null) {
    // Expired drafts are cleaned up when a new one is made, so they never count toward the limit.
    await supabase.from("enrolment_drafts").delete().lte("expires_at", new Date().toISOString());
    const { data: row, error } = await supabase
      .from("enrolment_drafts")
      .insert({ title, step, student_id: studentId, data: json })
      .select("id, version, updated_at")
      .single();
    if (error) {
      const friendly = fail(error);
      // Too many drafts and similar rules are the person's to fix, so they are not retried.
      return { ok: false, reason: reasonFor(friendly.kind), message: friendly.error };
    }
    return { ok: true, id: row.id, version: row.version, savedAt: row.updated_at };
  }

  if (version === null) return { ok: false, reason: "rejected", message: MESSAGES.error };
  const { data: rows, error } = await supabase
    .from("enrolment_drafts")
    .update({ title, step, data: json })
    .eq("id", id)
    .eq("version", version)
    .select("id, version, updated_at");
  if (error) {
    const friendly = fail(error);
    return { ok: false, reason: reasonFor(friendly.kind), message: friendly.error };
  }
  const row = rows[0];
  if (row !== undefined) return { ok: true, id: row.id, version: row.version, savedAt: row.updated_at };

  // Nothing changed: either someone else saved a newer version, or the draft is gone.
  const { data: still } = await supabase.from("enrolment_drafts").select("id").eq("id", id).maybeSingle();
  return still === null
    ? { ok: false, reason: "gone", message: MESSAGES.gone }
    : { ok: false, reason: "conflict", message: MESSAGES.conflict };
}

/** Deletes one of the person's own drafts. Deleting one that is already gone is fine. */
export async function deleteDraft(id: unknown): Promise<ActionResult> {
  await requireActiveUser();
  const parsed = z.uuid().safeParse(id);
  if (!parsed.success) return fail({ code: "P0001", message: "Check the request." });
  const supabase = await createClient();
  const { error } = await supabase.from("enrolment_drafts").delete().eq("id", parsed.data);
  if (error) return fail(error);
  return ok(undefined);
}

/** The latest saved copy of a draft, for "load the newer version" after a conflict. */
export async function fetchDraft(id: unknown): Promise<ActionResult<LoadedDraft>> {
  await requireActiveUser();
  const parsed = z.uuid().safeParse(id);
  if (!parsed.success) return fail({ code: "P0001", message: "Check the request." });
  const draft = await loadDraft(parsed.data);
  if (draft === null) return fail({ code: "P0001", message: "That draft is no longer there." });
  return ok(draft);
}
