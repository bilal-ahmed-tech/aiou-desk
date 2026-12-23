import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { DraftSummary, LoadedDraft } from "@/lib/drafts";

const COLUMNS = "id, title, step, student_id, updated_at";

function summary(row: { id: string; title: string; step: number; student_id: string | null; updated_at: string }): DraftSummary {
  return { id: row.id, title: row.title, step: row.step, studentId: row.student_id, updatedAt: row.updated_at };
}

/** The signed-in person's own drafts, newest first. Row security means nobody else's can appear. */
export async function listDrafts(): Promise<DraftSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("enrolment_drafts")
    .select(COLUMNS)
    .gt("expires_at", new Date().toISOString())
    .order("updated_at", { ascending: false })
    .limit(20);
  if (error) return [];
  return data.map(summary);
}

/** One of the person's own drafts, or null when it is missing, expired or not theirs. */
export async function loadDraft(id: string): Promise<LoadedDraft | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("enrolment_drafts")
    .select(`${COLUMNS}, version, data`)
    .eq("id", id)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (error || data === null) return null;
  return { ...summary(data), version: data.version, data: data.data };
}
