import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { syncToSheet } from "@/lib/backup-sync";
import { cronSecret } from "@/lib/env";
import { isDue, isFrequency } from "@/lib/backup-schedule";
import { createAdminClient } from "@/lib/supabase/admin";

function sameSecret(given: string, expected: string): boolean {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * GET /backup/cron : run by a scheduler (for example Vercel Cron, once a day on the free plan).
 * It checks the owner's chosen frequency and only copies to the Sheet when one is due.
 * Protected by CRON_SECRET, sent as "Authorization: Bearer <secret>".
 */
export async function GET(request: NextRequest) {
  const secret = cronSecret();
  if (secret === null) return new NextResponse("Not set up.", { status: 503 });
  const given = (request.headers.get("authorization") ?? "").replace(/^Bearer /, "");
  if (!sameSecret(given, secret)) return new NextResponse("Not allowed.", { status: 401 });

  const admin = createAdminClient();
  if (admin === null) return new NextResponse("Not set up.", { status: 503 });

  const { data: settings, error } = await admin
    .from("settings")
    .select("backup_sheet_id, backup_frequency, backup_last_synced_at")
    .eq("id", true)
    .maybeSingle();
  if (error || settings === null) return new NextResponse("Settings could not be read.", { status: 500 });

  const frequency = isFrequency(settings.backup_frequency) ? settings.backup_frequency : "off";
  if (settings.backup_sheet_id === null || !isDue(frequency, settings.backup_last_synced_at, new Date())) {
    return NextResponse.json({ ran: false });
  }

  let status: string;
  let ok = true;
  try {
    status = await syncToSheet(settings.backup_sheet_id, admin);
  } catch (e) {
    ok = false;
    status = e instanceof Error ? e.message : "The copy failed.";
  }
  await admin
    .from("settings")
    .update({ backup_last_status: status, backup_last_ok: ok, ...(ok ? { backup_last_synced_at: new Date().toISOString() } : {}) })
    .eq("id", true);
  return NextResponse.json({ ran: true, ok }, { status: ok ? 200 : 500 });
}
