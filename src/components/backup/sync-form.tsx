"use client";

import { useState, useTransition } from "react";
import { saveSyncSettings, syncNow } from "@/app/(app)/backup/sync-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FREQUENCIES, FREQUENCY_LABELS, type Frequency } from "@/lib/backup-schedule";

export function SyncForm({
  initialSheet,
  initialFrequency,
  lastStatus,
  lastSyncedLabel,
}: {
  initialSheet: string;
  initialFrequency: Frequency;
  lastStatus: string | null;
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
    <form onSubmit={save} className="space-y-3">
      <div className="space-y-1.5">
        <label htmlFor="sheet" className="text-sm font-medium">Google Sheet link</label>
        <Input id="sheet" value={sheet} onChange={(e) => setSheet(e.target.value)} placeholder="https://docs.google.com/spreadsheets/d/…" />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="frequency" className="text-sm font-medium">How often to copy</label>
        <select
          id="frequency"
          value={frequency}
          onChange={(e) => setFrequency(FREQUENCIES.find((f) => f === e.target.value) ?? "off")}
          className="h-9 w-full rounded-md border border-neutral-300 bg-transparent px-3 text-sm"
        >
          {FREQUENCIES.map((f) => (
            <option key={f} value={f}>{FREQUENCY_LABELS[f]}</option>
          ))}
        </select>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>{pending ? "Working…" : "Save"}</Button>
        <Button type="button" variant="outline" onClick={now} disabled={pending}>Copy now</Button>
      </div>
      {message ? (
        <p role={message.ok ? "status" : "alert"} className={message.ok ? "text-sm" : "text-sm text-danger-700 dark:text-danger-300"}>
          {message.text}
        </p>
      ) : null}
      {lastStatus ? (
        <p className="text-sm text-neutral-600">
          Last copy{lastSyncedLabel ? ` (${lastSyncedLabel})` : ""}: {lastStatus}
        </p>
      ) : null}
    </form>
  );
}
