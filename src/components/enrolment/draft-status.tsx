"use client";

import { useState } from "react";
import { CloudOff, LoaderCircle, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DraftStatus } from "@/lib/draft-saver";

const TIME = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" });

/**
 * One line that always says where the draft stands. A conflict, which needs a choice, is a
 * separate alert so it cannot be missed.
 */
export function DraftStatusBar({
  status,
  hasDraft,
  onLoadNewer,
  onKeepMine,
  onDelete,
}: {
  status: DraftStatus;
  hasDraft: boolean;
  onLoadNewer: () => Promise<void>;
  onKeepMine: () => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  if (status.kind === "conflict") {
    return (
      <div role="alert" className="space-y-3 rounded-lg border border-warning-700 bg-warning-50 px-4 py-3 text-sm text-warning-800 dark:text-warning-300">
        <p className="flex items-start gap-2 font-medium">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          This draft was changed in another tab or on another device.
        </p>
        <p>Saving is paused so nothing is overwritten. Choose which copy to continue with.</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" disabled={busy} onClick={() => run(onLoadNewer)}>
            Load the newer copy
          </Button>
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => run(onKeepMine)}>
            Keep mine as a new draft
          </Button>
        </div>
      </div>
    );
  }

  let line: React.ReactNode;
  if (status.kind === "saving") {
    line = (
      <span className="inline-flex items-center gap-1.5">
        <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
        Saving the draft…
      </span>
    );
  } else if (status.kind === "saved") {
    line = `Draft saved at ${TIME.format(new Date(status.savedAt))}`;
  } else if (status.kind === "retrying") {
    line = (
      <span className="inline-flex items-start gap-1.5 text-warning-800 dark:text-warning-300">
        <CloudOff className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        Cannot reach the server. Your changes stay on this screen and are saved when the connection is back. Do not close
        the page yet.
      </span>
    );
  } else if (status.kind === "rejected") {
    line = <span className="text-danger-700 dark:text-danger-300">{status.message} The form still works, but it is not saved as a draft.</span>;
  } else if (hasDraft) {
    line = "Draft saved";
  } else {
    line = "Your progress is saved as a draft once you start typing.";
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-muted-foreground">
      <p role="status" aria-live="polite">
        {line}
        <span className="block sm:inline sm:before:content-['_·_']">
          Passwords, photos and files are never saved in a draft.
        </span>
      </p>
      {hasDraft ? (
        confirming ? (
          <span className="flex items-center gap-2">
            <span>Delete this draft?</span>
            <Button type="button" size="sm" variant="destructive" disabled={busy} onClick={() => run(onDelete)}>
              Yes, delete
            </Button>
            <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => setConfirming(false)}>
              Keep it
            </Button>
          </span>
        ) : (
          <Button type="button" size="sm" variant="ghost" onClick={() => setConfirming(true)}>
            Delete draft
          </Button>
        )
      ) : null}
    </div>
  );
}
