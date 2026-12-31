import { Block, StatusStripSkeleton } from "@/components/skeletons";
import { DATASET_LABELS, DATASETS } from "@/lib/backup";

const CARD =
  "space-y-3 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgb(15_23_42/0.05)] sm:p-5 dark:shadow-[0_1px_2px_rgb(0_0_0/0.4)]";

/** Backup and import while they load: the real title, card titles and words, grey where the live values go. */
export default function BackupLoading() {
  return (
    <div className="max-w-2xl space-y-8" role="status" aria-label="Loading backup">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">Backup and import</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Download your records as spreadsheet files, copy them to Google Sheets, or add many students at
          once. Only the owner can see this page.
        </p>
      </header>

      <StatusStripSkeleton />

      <section aria-hidden="true" className={CARD}>
        <h2 className="text-sm font-semibold tracking-tight">Storage</h2>
        <p className="text-sm text-muted-foreground">
          Photos are made smaller before they are uploaded, so storage lasts longer. Tell the app the size of
          your plan and the bar above shows how much is left.
        </p>
        <Block className="h-9 w-56" />
      </section>

      <section aria-hidden="true" className={CARD}>
        <h2 className="text-sm font-semibold tracking-tight">Download a backup</h2>
        <p className="text-sm text-muted-foreground">
          Each file opens in Excel and in Google Sheets. Cancelled payments are included and marked, so the
          files match the books. The Documents file and the proof_name column list file names only; the
          files themselves stay in storage.
        </p>
        <ul className="space-y-2">
          {DATASETS.map((set) => (
            <li key={set} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm">
              <span>{DATASET_LABELS[set]}</span>
              <Block className="h-6 w-24" />
            </li>
          ))}
        </ul>
      </section>

      <section aria-hidden="true" className={CARD}>
        <h2 className="text-sm font-semibold tracking-tight">Sync to Google Sheets</h2>
        <Block className="h-4 w-full" />
        <Block className="h-9 w-full" />
      </section>
    </div>
  );
}
