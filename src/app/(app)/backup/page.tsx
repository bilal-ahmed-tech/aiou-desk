import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ImportForm } from "@/components/backup/import-form";
import { SyncForm } from "@/components/backup/sync-form";
import { buttonVariants } from "@/components/ui/button";
import { requireActiveUser } from "@/lib/auth";
import { DATASETS, DATASET_LABELS } from "@/lib/backup";
import { isFrequency } from "@/lib/backup-schedule";
import { readServiceAccount } from "@/lib/google-sheets";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Backup and import" };

export default async function BackupPage() {
  const user = await requireActiveUser();
  if (user.role !== "owner") redirect("/");

  const supabase = await createClient();
  const { data: settings } = await supabase
    .from("settings")
    .select("backup_sheet_id, backup_frequency, backup_last_status, backup_last_synced_at")
    .eq("id", true)
    .maybeSingle();
  const account = readServiceAccount();
  const frequency = settings && isFrequency(settings.backup_frequency) ? settings.backup_frequency : "off";

  return (
    <div className="max-w-2xl space-y-8">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">Backup and import</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Download your records as spreadsheet files, or add many students at once.
        </p>
      </header>

      <section aria-labelledby="backup-h" className="space-y-3">
        <h2 id="backup-h" className="text-base font-semibold">
          Download a backup
        </h2>
        <p className="text-sm text-neutral-600">
          Each file opens in Excel and in Google Sheets. Voided payments are included and marked, so the
          files match the books.
        </p>
        <ul className="space-y-2">
          {DATASETS.map((set) => (
            <li key={set} className="flex items-center justify-between gap-3 rounded-md border border-neutral-200 px-3 py-2 text-sm">
              <span>{DATASET_LABELS[set]}</span>
              <span className="flex gap-2">
                <a href={`/backup/export?set=${set}`} download className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                  CSV
                </a>
                <a href={`/backup/export?set=${set}&format=json`} download className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                  JSON
                </a>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="sheet-h" className="space-y-3">
        <h2 id="sheet-h" className="text-base font-semibold">Copy to Google Sheets</h2>
        {account === null ? (
          <p className="rounded-md border border-neutral-200 p-3 text-sm text-neutral-700">
            Google is not set up yet. Add the service account key to the app settings first (see the steps below).
          </p>
        ) : (
          <p className="text-sm text-neutral-700">
            Share your sheet with <span className="font-mono">{account.client_email}</span> as an editor, then paste its link.
            Each table gets its own tab, and the tabs are replaced on every copy.
          </p>
        )}
        <SyncForm
          initialSheet={settings?.backup_sheet_id ? `https://docs.google.com/spreadsheets/d/${settings.backup_sheet_id}` : ""}
          initialFrequency={frequency}
          lastStatus={settings?.backup_last_status ?? null}
          lastSyncedLabel={settings?.backup_last_synced_at ? new Date(settings.backup_last_synced_at).toLocaleString("en-PK", { timeZone: "Asia/Karachi" }) : null}
        />
        <details className="rounded-md border border-neutral-200 p-3 text-sm">
          <summary className="cursor-pointer font-medium">One-time setup steps</summary>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-neutral-700">
            <li>In Google Cloud, create a service account and turn on the Google Sheets API.</li>
            <li>Create a JSON key for it. Put the whole JSON in the app setting GOOGLE_SERVICE_ACCOUNT_JSON.</li>
            <li>Put your Supabase service role key in SUPABASE_SERVICE_ROLE_KEY, and any long random text in CRON_SECRET.</li>
            <li>Set a scheduler to call /backup/cron every hour with the header Authorization: Bearer plus the secret. The file vercel.json does this on Vercel.</li>
            <li>Choose the frequency here. The scheduler only copies when one is due. Copy now works without the scheduler.</li>
          </ol>
        </details>
      </section>

      <section aria-labelledby="import-h" className="space-y-3">
        <h2 id="import-h" className="text-base font-semibold">
          Import students
        </h2>
        <p className="text-sm text-neutral-600">
          The first line must name the columns full_name, father_name, cnic and phone. Email and address
          are optional. A student whose CNIC already exists is skipped, never changed. Up to 500 per file.
        </p>
        <a href="/templates/students-import.csv" download className="text-sm underline underline-offset-2">
          Download an example file
        </a>
        <ImportForm />
      </section>
    </div>
  );
}
