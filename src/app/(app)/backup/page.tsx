import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { FileSpreadsheet } from "lucide-react";
import { ImportForm } from "@/components/backup/import-form";
import { StorageLimitForm } from "@/components/backup/storage-limit-form";
import { StatusStripSkeleton } from "@/components/skeletons";
import { StatusStrip } from "@/components/dashboard/status-strip";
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
  if (user.role !== "owner") redirect("/dashboard");

  const supabase = await createClient();
  const { data: settings } = await supabase
    .from("settings")
    .select("backup_sheet_id, backup_frequency, backup_last_status, backup_last_ok, backup_last_synced_at, storage_limit_mb")
    .eq("id", true)
    .maybeSingle();
  const account = readServiceAccount();
  const frequency = settings && isFrequency(settings.backup_frequency) ? settings.backup_frequency : "off";

  return (
    <div className="max-w-2xl space-y-8 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-300 motion-safe:ease-out-quint">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">Backup and import</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Download your records as spreadsheet files, copy them to Google Sheets, or add many students at
          once. Only the owner can see this page.
        </p>
      </header>

      <Suspense fallback={<StatusStripSkeleton />}>
        <StatusStrip />
      </Suspense>

      <section aria-labelledby="storage-h" id="storage" className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgb(15_23_42/0.05)] sm:p-5 dark:shadow-[0_1px_2px_rgb(0_0_0/0.4)]">
        <h2 id="storage-h" className="text-sm font-semibold tracking-tight">
          Storage
        </h2>
        <p className="text-sm text-muted-foreground">
          Photos are made smaller before they are uploaded, so storage lasts longer. Tell the app the size of
          your plan and the bar above shows how much is left.
        </p>
        <StorageLimitForm initialGb={Math.round(((settings?.storage_limit_mb ?? 1024) / 1024) * 100) / 100} />
      </section>

      <section aria-labelledby="backup-h" className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgb(15_23_42/0.05)] sm:p-5 dark:shadow-[0_1px_2px_rgb(0_0_0/0.4)]">
        <h2 id="backup-h" className="text-sm font-semibold tracking-tight">
          Download a backup
        </h2>
        <p className="text-sm text-muted-foreground">
          Each file opens in Excel and in Google Sheets. Cancelled payments are included and marked, so the
          files match the books. The Documents file and the proof_name column list file names only; the
          files themselves stay in storage.
        </p>
        <ul className="space-y-2">
          {DATASETS.map((set) => (
            <li
              key={set}
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-lg border border-border bg-card px-4 py-3 text-sm"
            >
              <span className="flex min-w-0 items-center gap-2">
                <FileSpreadsheet aria-hidden="true" className="size-4 shrink-0 text-neutral-500" />
                <span className="truncate">{DATASET_LABELS[set]}</span>
              </span>
              <span className="flex gap-2">
                <a
                  href={`/backup/export?set=${set}`}
                  download
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                >
                  CSV
                </a>
                <a
                  href={`/backup/export?set=${set}&format=json`}
                  download
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                >
                  JSON
                </a>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="sheet-h" className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgb(15_23_42/0.05)] sm:p-5 dark:shadow-[0_1px_2px_rgb(0_0_0/0.4)]">
        <h2 id="sheet-h" className="text-sm font-semibold tracking-tight">Sync to Google Sheets</h2>
        {account === null ? (
          <p className="rounded-md border border-border p-3 text-sm text-neutral-700">
            Google is not set up yet. Add the service account key to the app settings first (see the steps below).
          </p>
        ) : (
          <p className="text-sm text-neutral-700">
            Share your sheet with <span className="font-mono">{account.client_email}</span> as an editor, then paste its link.
            Each table gets its own tab, and the tabs are replaced on every copy. Document and payment-proof
            files stay in storage; the sheet keeps only their names.
          </p>
        )}
        <SyncForm
          initialSheet={settings?.backup_sheet_id ? `https://docs.google.com/spreadsheets/d/${settings.backup_sheet_id}` : ""}
          initialFrequency={frequency}
          lastStatus={settings?.backup_last_status ?? null}
          lastOk={settings?.backup_last_ok ?? null}
          lastSyncedLabel={settings?.backup_last_synced_at ? new Date(settings.backup_last_synced_at).toLocaleString("en-PK", { timeZone: "Asia/Karachi" }) : null}
        />
        <details className="rounded-md border border-border p-3 text-sm">
          <summary className="cursor-pointer font-medium">One-time setup steps</summary>
          <ol className="mt-2 list-decimal [overflow-wrap:anywhere] space-y-1 pl-5 text-neutral-700">
            <li>In Google Cloud, create a service account and turn on the Google Sheets API.</li>
            <li>Create a JSON key for it. Put the whole JSON in the app setting GOOGLE_SERVICE_ACCOUNT_JSON.</li>
            <li>Put your Supabase service role key in SUPABASE_SERVICE_ROLE_KEY, and any long random text in CRON_SECRET.</li>
            <li>Set a scheduler to call /backup/cron with the header Authorization: Bearer plus the secret. The file vercel.json does this once a day on Vercel. Calling it every hour needs Vercel Pro or an outside scheduler.</li>
            <li>Choose the frequency here. The scheduler only copies when one is due. Sync now works without the scheduler.</li>
          </ol>
        </details>
      </section>

      <section aria-labelledby="import-h" className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgb(15_23_42/0.05)] sm:p-5 dark:shadow-[0_1px_2px_rgb(0_0_0/0.4)]">
        <h2 id="import-h" className="text-sm font-semibold tracking-tight">
          Import students
        </h2>
        <p className="text-sm text-muted-foreground">
          The first line must name the columns full_name, father_name, cnic and phone. Email and address
          are optional. A student whose CNIC already exists is skipped, never changed. Up to 500 per file.
        </p>
        <a href="/templates/students-import.csv" download className="flex min-h-6 w-fit items-center text-sm font-medium text-primary-text underline underline-offset-2 transition-colors hover:no-underline">
          Download an example file
        </a>
        <ImportForm />
      </section>
    </div>
  );
}
