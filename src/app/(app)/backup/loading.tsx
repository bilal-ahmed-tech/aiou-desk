import { Block, StatusStripSkeleton } from "@/components/skeletons";
import { DATASET_LABELS, DATASETS } from "@/lib/backup";
import { Card, SettingsCard } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";

/** Backup and import while they load: the real title, card titles and words, grey where the live values go. */
export default function BackupLoading() {
  return (
    <div className="max-w-2xl space-y-8" role="status" aria-label="Loading backup">
      <PageHeader
        title="Backup and import"
        description="Download your records as spreadsheet files, copy them to Google Sheets, or add many students at once. Only the owner can see this page."
      />

      <StatusStripSkeleton />

      <SettingsCard id="storage" title="Storage" description="Photos are made smaller before they are uploaded, so storage lasts longer. Tell the app the size of your plan and the bar above shows how much is left." aria-hidden="true">
        <Block className="h-9 w-56" />
      </SettingsCard>

      <SettingsCard id="backup" title="Download a backup" description="Each file opens in Excel and in Google Sheets. Cancelled payments are included and marked, so the files match the books. The Documents file and the proof_name column list file names only; the files themselves stay in storage." aria-hidden="true">
        <ul className="space-y-2">
          {DATASETS.map((set) => (
            <Card as="li" className="flex items-center justify-between gap-3 px-4 py-3 text-sm" key={set}>
              <span>{DATASET_LABELS[set]}</span>
              <Block className="h-6 w-24" />
            </Card>
          ))}
        </ul>
      </SettingsCard>

      <SettingsCard id="sync-to-google-sheets" title="Sync to Google Sheets" aria-hidden="true"><Block className="h-4 w-full" />
        <Block className="h-9 w-full" />
      </SettingsCard>
    </div>
  );
}
