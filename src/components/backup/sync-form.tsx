"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2, RefreshCw, XCircle } from "lucide-react";
import { saveSyncSettings, syncNow } from "@/app/(app)/backup/sync-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FREQUENCIES, FREQUENCY_LABELS, type Frequency } from "@/lib/backup-schedule";
import { cn } from "@/lib/utils";

const SELECT_CLASS =
  "h-9 w-full rounded-md border border-input bg-card px-3 text-sm transition-[color,background-color,border-color,box-shadow] duration-150 ease-out outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function SyncForm({
  initialSheet,
  initialFrequency,
  lastStatus,
  lastOk,
  lastSyncedLabel,
}: {
  initialSheet: string;
  initialFrequency: Frequency;
  lastStatus: string | null;
  /** Whether the last scheduled or manual copy succeeded. */
  lastOk: boolean | null;
  lastSyncedLabel: string | null;
}) {
  const [sheet, setSheet] = useState(initialSheet);
  const [frequency, setFrequency] = useState<Frequency>(initialFrequency);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [syncing, setSyncing] = useState(false);

  function save(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    start(async () => {
      const result = await saveSyncSettings({ sheet, frequency });
      setMessage(result.ok ? { ok: true, text: "Saved." } : { ok: false, text: result.error });
    });
  }

  /** Saves the link and frequency you see on screen, then copies straight away, so nothing is synced from an old link. */
  function now() {
    setMessage(null);
    setSyncing(true);
    start(async () => {
      try {
        const saved = await saveSyncSettings({ sheet, frequency });
        if (!saved.ok) {
          setMessage({ ok: false, text: saved.error });
          return;
        }
        const result = await syncNow();
        setMessage(result.ok ? { ok: true, text: result.data } : { ok: false, text: result.error });
      } finally {
        setSyncing(false);
      }
    });
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="sheet" className="text-sm font-medium">
          Google Sheet link
        </label>
        <Input
          id="sheet"
          value={sheet}
          onChange={(e) => setSheet(e.target.value)}
          placeholder="https://docs.google.com/spreadsheets/d/…"
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="frequency" className="text-sm font-medium">
          How often to sync automatically
        </label>
        <select
          id="frequency"
          value={frequency}
          onChange={(e) => setFrequency(FREQUENCIES.find((f) => f === e.target.value) ?? "off")}
          className={SELECT_CLASS}
        >
          {FREQUENCIES.map((f) => (
            <option key={f} value={f}>
              {FREQUENCY_LABELS[f]}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={now} disabled={pending} aria-busy={syncing}>
          {syncing ? <Loader2 className="animate-spin" aria-hidden="true" /> : <RefreshCw aria-hidden="true" />}
          {syncing ? "Syncing…" : "Sync now"}
        </Button>
        <Button type="submit" variant="outline" disabled={pending}>
          {pending && !syncing ? "Saving…" : "Save settings"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Sync now saves the link above and copies every table to the sheet straight away.
      </p>
      {message ? (
        <p
          role={message.ok ? "status" : "alert"}
          className={cn(
            "flex items-center gap-1.5 text-sm",
            message.ok
              ? "text-success-700 dark:text-success-300"
              : "text-danger-700 dark:text-danger-300",
          )}
        >
          {message.ok ? (
            <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
          ) : (
            <XCircle aria-hidden="true" className="size-4 shrink-0" />
          )}
          {message.text}
        </p>
      ) : null}
      {lastStatus ? (
        <p
          className={cn(
            "flex items-start gap-1.5 text-sm",
            lastOk === false ? "text-danger-700 dark:text-danger-300" : "text-muted-foreground",
          )}
        >
          {lastOk === false ? (
            <XCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          ) : lastOk === true ? (
            <CheckCircle2
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-success-700 dark:text-success-300"
            />
          ) : null}
          <span>
            Last sync{lastSyncedLabel ? ` (${lastSyncedLabel})` : ""}: {lastStatus}
          </span>
        </p>
      ) : null}
    </form>
  );
}
