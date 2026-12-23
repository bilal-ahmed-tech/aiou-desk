"use client";

import { useState, useTransition } from "react";
import { saveStorageLimit } from "@/app/(app)/backup/storage-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** The owner types the size of the storage plan once, so the status bar can say how much is left. */
export function StorageLimitForm({ initialGb }: { initialGb: number }) {
  const [gb, setGb] = useState(String(initialGb));
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  function save(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    const value = Number(gb);
    if (gb.trim() === "" || !Number.isFinite(value)) {
      setMessage({ ok: false, text: "Enter the size as a number, for example 1 or 8." });
      return;
    }
    start(async () => {
      const result = await saveStorageLimit({ gb: value });
      setMessage(result.ok ? { ok: true, text: "Saved." } : { ok: false, text: result.error });
    });
  }

  return (
    <form onSubmit={save} className="flex flex-wrap items-end gap-3" noValidate>
      <div className="w-40">
        <label htmlFor="storage-gb" className="mb-1.5 block text-sm font-medium">
          Storage plan size (GB)
        </label>
        <Input
          id="storage-gb"
          inputMode="decimal"
          value={gb}
          onChange={(e) => setGb(e.target.value)}
          aria-describedby="storage-gb-help"
          className="tabular-nums"
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
      <p id="storage-gb-help" className="basis-full text-xs text-muted-foreground">
        The free Supabase plan includes 1 GB of file storage. The Pro plan includes 100 GB.
      </p>
      {message ? (
        <p role={message.ok ? "status" : "alert"} className={message.ok ? "basis-full text-sm text-success-700 dark:text-success-300" : "basis-full text-sm text-danger-700 dark:text-danger-300"}>
          {message.text}
        </p>
      ) : null}
    </form>
  );
}
