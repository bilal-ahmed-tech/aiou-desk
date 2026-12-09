import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ImportForm } from "@/components/backup/import-form";
import { buttonVariants } from "@/components/ui/button";
import { requireActiveUser } from "@/lib/auth";
import { DATASETS, DATASET_LABELS } from "@/lib/backup";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Backup and import" };

export default async function BackupPage() {
  const user = await requireActiveUser();
  if (user.role !== "owner") redirect("/");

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
        <ul className="grid gap-2 sm:grid-cols-2">
          {DATASETS.map((set) => (
            <li key={set}>
              <a
                href={`/backup/export?set=${set}`}
                download
                className={cn(buttonVariants({ variant: "outline" }), "w-full justify-start")}
              >
                {DATASET_LABELS[set]}
              </a>
            </li>
          ))}
        </ul>
        <details className="rounded-md border border-neutral-200 p-3 text-sm">
          <summary className="cursor-pointer font-medium">Put a backup in Google Sheets</summary>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-neutral-700">
            <li>Download a file above.</li>
            <li>In Google Sheets choose File, Import, then Upload, and pick the file.</li>
            <li>Choose Create new spreadsheet, or Insert new sheet to keep one workbook of all tables.</li>
          </ol>
          <p className="mt-2 text-neutral-600">
            The app cannot write to your Google account by itself yet. That needs a Google sign-in set up
            first.
          </p>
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
