import { DATASETS, DATASET_LABELS, loadDataset, type Db } from "@/lib/backup";
import { writeTables, type SheetTable } from "@/lib/google-sheets";

/** Copies every table into the Google Sheet. Returns a short message for the Backup page. */
export async function syncToSheet(sheetId: string, client?: Db): Promise<string> {
  const tables: SheetTable[] = [];
  for (const set of DATASETS) {
    const data = await loadDataset(set, client);
    if (!data.ok) throw new Error(`${DATASET_LABELS[set]}: ${data.error}`);
    tables.push({ title: DATASET_LABELS[set], headers: data.headers, rows: data.rows });
  }
  await writeTables(sheetId, tables);
  const total = tables.reduce((n, t) => n + t.rows.length, 0);
  return `Copied ${total} rows into ${tables.length} tabs.`;
}
