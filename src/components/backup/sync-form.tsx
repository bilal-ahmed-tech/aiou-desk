"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Info, Loader2, RefreshCw, XCircle } from "lucide-react";
import { saveSyncSettings, syncNow } from "@/app/(app)/backup/sync-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  FREQUENCIES,
  FREQUENCY_LABELS,
  isFrequencyAvailable,
  type Frequency,
} from "@/lib/backup-schedule";
import { cn } from "@/lib/utils";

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
  const [frequency, setFrequency] = useState<Frequency>(
    // A copy saved as hourly before this was switched off keeps running; show it as daily.
    isFrequencyAvailable(initialFrequency) ? initialFrequency : "daily",
  );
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
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">How often to sync automatically</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {FREQUENCIES.map((f) => {
            const available = isFrequencyAvailable(f);
            return (
              <div
                key={f}
                className={cn(
                  "flex min-h-11 items-center gap-2 rounded-md border bg-card px-3",
                  frequency === f && available && "border-primary ring-1 ring-primary",
                  !available && "bg-muted/40",
                )}
              >
                <label
                  className={cn(
                    "flex min-h-11 flex-1 items-center gap-2 text-sm",
                    available ? "cursor-pointer" : "cursor-not-allowed text-muted-foreground",
                  )}
                >
                  <input
                    type="radio"
                    name="frequency"
                    value={f}
                    checked={frequency === f}
                    disabled={!available}
                    onChange={() => setFrequency(f)}
                    className="size-4 accent-primary"
                  />
                  {FREQUENCY_LABELS[f]}
                </label>
                {available ? null : (
                  <Popover>
                    <PopoverTrigger className="inline-flex min-h-8 items-center gap-1 rounded-full border bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
                      <Info aria-hidden="true" className="size-3.5" />
                      Needs Pro<span className="sr-only"> for every hour, tap for details</span>
                    </PopoverTrigger>
                    <PopoverContent align="end">
                      <PopoverTitle className="font-medium">
                        Every hour needs Vercel Pro
                      </PopoverTitle>
                      <PopoverDescription className="mt-1 text-muted-foreground">
                        Vercel&rsquo;s free plan can run a scheduled job once a day. Upgrade to
                        Vercel Pro to copy every hour. Until then, choose every day. Sync now always
                        works.
                      </PopoverDescription>
                    </PopoverContent>
                  </Popover>
                )}
              </div>
            );
          })}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={now} disabled={pending} aria-busy={syncing}>
          {syncing ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw aria-hidden="true" />
          )}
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
