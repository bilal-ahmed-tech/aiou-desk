import Link from "next/link";
import { CheckCircle2, CircleAlert, Info, TriangleAlert, type LucideIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import {
  backupView,
  storageView,
  type BackupView,
  type StorageView,
  type Tone,
} from "@/lib/system-status";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/lib/format";

const ICON: Record<Tone, LucideIcon> = { ok: CheckCircle2, warn: TriangleAlert, danger: CircleAlert, neutral: Info };
const ICON_COLOUR: Record<Tone, string> = {
  ok: "text-success-700 dark:text-success-300",
  warn: "text-warning-700 dark:text-warning-300",
  danger: "text-danger-700 dark:text-danger-300",
  neutral: "text-muted-foreground",
};
const BAR_COLOUR: Record<Tone, string> = {
  ok: "bg-brand-600 dark:bg-brand-500",
  warn: "bg-warning-700 dark:bg-warning-300",
  danger: "bg-danger-700 dark:bg-danger-300",
  neutral: "bg-muted-foreground",
};

interface StorageData {
  view: StorageView;
  files: number;
  database: string;
}

function numberOf(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function StorageCell({ data, failed }: { data: StorageData | null; failed: boolean }) {
  if (data === null) {
    return (
      <div className="bg-card p-4">
        <p className="text-xs font-medium text-muted-foreground">Storage</p>
        <p role={failed ? "alert" : undefined} className="mt-2 flex items-start gap-2 text-sm">
          <CircleAlert aria-hidden="true" className={cn("mt-0.5 size-4 shrink-0", ICON_COLOUR.danger)} />
          <span>Could not read the storage size right now. Refresh the page to try again.</span>
        </p>
      </div>
    );
  }
  const { view } = data;
  const Icon = ICON[view.tone];
  return (
    <div className="bg-card p-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-xs font-medium text-muted-foreground">Storage</p>
        <span className="text-xs text-muted-foreground tabular-nums">{view.percent}% used</span>
      </div>
      <p className="mt-1.5 text-sm font-medium tabular-nums">
        {view.used} <span className="font-normal text-muted-foreground">of {view.limit} used</span>
      </p>
      <div
        role="progressbar"
        aria-label="Storage used"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(view.percent)}
        aria-valuetext={`${view.used} of ${view.limit} used, ${view.left} left`}
        className="mt-2.5 h-2 overflow-hidden rounded-full bg-muted"
      >
        <div className={cn("bar-grow h-full rounded-full transition-[width] duration-500 ease-out-quint", BAR_COLOUR[view.tone])} style={{ width: `${Math.max(view.percent, view.percent > 0 ? 1 : 0)}%` }} />
      </div>
      <p className="mt-2 text-xs text-muted-foreground tabular-nums">
        {view.left} left · {data.files} {data.files === 1 ? "file" : "files"} · database {data.database}
      </p>
      {view.message !== null ? (
        <p role={view.tone === "danger" ? "alert" : "status"} className="mt-2 flex items-start gap-2 text-sm">
          <Icon aria-hidden="true" className={cn("mt-0.5 size-4 shrink-0", ICON_COLOUR[view.tone])} />
          <span>{view.message}</span>
        </p>
      ) : null}
    </div>
  );
}

function BackupCell({ view, lastSyncedAt }: { view: BackupView; lastSyncedAt: string | null }) {
  const Icon = ICON[view.tone];
  return (
    <div className="bg-card p-4">
      <p className="text-xs font-medium text-muted-foreground">Backup</p>
      <div role={view.urgent ? "alert" : undefined}>
        <p className="mt-1.5 flex items-start gap-2 text-sm font-medium">
          <Icon aria-hidden="true" className={cn("mt-0.5 size-4 shrink-0", ICON_COLOUR[view.tone])} />
          <span>
            {lastSyncedAt !== null && view.tone === "ok" ? <time dateTime={lastSyncedAt} title={formatDateTime(lastSyncedAt)}>{view.headline}</time> : view.headline}
          </span>
        </p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">{view.detail}</p>
      </div>
      {view.action !== null ? (
        <Link href={view.action.href} className={cn(buttonVariants({ variant: view.tone === "danger" ? "default" : "outline", size: "sm" }), "mt-3 min-h-8")}>
          {view.action.label}
        </Link>
      ) : null}
    </div>
  );
}

/**
 * Owner only. Two facts the owner should never have to hunt for: how much file storage is left, and
 * whether the last backup worked. A problem is written out in words and announced, never only coloured.
 */
export async function StatusStrip({ className }: { className?: string }) {
  const supabase = await createClient();
  const [settings, storage] = await Promise.all([
    supabase
      .from("settings")
      .select("backup_sheet_id, backup_frequency, backup_last_ok, backup_last_status, backup_last_synced_at, storage_limit_mb")
      .eq("id", true)
      .maybeSingle(),
    supabase.rpc("storage_status"),
  ]);

  let storageData: StorageData | null = null;
  if (storage.error === null && storage.data !== null && typeof storage.data === "object" && !Array.isArray(storage.data)) {
    const raw = storage.data as Record<string, unknown>;
    const limit = numberOf(raw.limit_bytes) || (settings.data?.storage_limit_mb ?? 1024) * 1024 * 1024;
    storageData = {
      view: storageView(numberOf(raw.files_bytes), limit),
      files: numberOf(raw.files_count),
      database: storageView(numberOf(raw.db_bytes), limit).used,
    };
  }

  const backup: BackupView =
    settings.error === null && settings.data !== null
      ? backupView(
          {
            sheetId: settings.data.backup_sheet_id,
            frequency: settings.data.backup_frequency,
            lastOk: settings.data.backup_last_ok,
            lastStatus: settings.data.backup_last_status,
            lastSyncedAt: settings.data.backup_last_synced_at,
          },
          new Date(),
        )
      : {
          tone: "danger",
          headline: "Could not read the backup status",
          detail: "Refresh the page. If this keeps happening, check the Backup page.",
          action: { label: "Open backup", href: "/backup" },
          urgent: true,
        };

  return (
    <section aria-label="System status" className={cn("grid gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-2", className)}>
      <StorageCell data={storageData} failed={storage.error !== null} />
      <BackupCell view={backup} lastSyncedAt={settings.data?.backup_last_synced_at ?? null} />
    </section>
  );
}
