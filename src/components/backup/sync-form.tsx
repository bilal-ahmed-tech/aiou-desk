"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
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

  function save(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    start(async () => {
      const result = await saveSyncSettings({ sheet, frequency });
      setMessage(result.ok ? { ok: true, text: "Saved." } : { ok: false, text: result.error });
    });
  }

  function now() {
    setMessage(null);
    start(async () => {
      const result = await syncNow();
      setMessage(result.ok ? { ok: true, text: result.data } : { ok: false, text: result.error });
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
          How often to copy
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
        <Button type="submit" disabled={pending}>
          {pending ? "Working…" : "Save"}
        </Button>
        <Button type="button" variant="outline" onClick={now} disabled={pending}>
          Copy now
        </Button>
      </div>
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
            Last copy{lastSyncedLabel ? ` (${lastSyncedLabel})` : ""}: {lastStatus}
          </span>
        </p>
      ) : null}
    </form>
  );
}
