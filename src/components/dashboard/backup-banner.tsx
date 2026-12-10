import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

/** A red note on the dashboard when the last Google Sheet copy failed. Owner only. */
export async function BackupBanner() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("settings")
    .select("backup_frequency, backup_last_ok, backup_last_status")
    .eq("id", true)
    .maybeSingle();
  if (data === null || data.backup_frequency === "off" || data.backup_last_ok !== false) return null;

  return (
    <p
      role="alert"
      className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-700 dark:text-danger-300"
    >
      The last backup to Google Sheets failed{data.backup_last_status ? `: ${data.backup_last_status}` : "."}{" "}
      <Link href="/backup" className="font-medium underline underline-offset-2">
        Open backup
      </Link>
    </p>
  );
}
