"use client";

import { useState, useTransition } from "react";
import { markManyChecked } from "@/app/(app)/admissions/bulk-actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

/** Owner only: marks every admission on this page of "Needs a check" as checked in one go. */
export function BulkCheck({ admissionIds }: { admissionIds: string[] }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const count = admissionIds.length;

  function run() {
    setError(null);
    start(async () => {
      const response = await markManyChecked({ admissionIds });
      if (!response.ok) {
        setError(response.error);
        return;
      }
      const { done, skipped } = response.data;
      setResult(
        `${done} marked as checked.${skipped > 0 ? ` ${skipped} were no longer waiting for a check.` : ""}`,
      );
      setOpen(false);
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) {
            setError(null);
            setResult(null);
          }
        }}
      >
        <DialogTrigger render={<Button variant="outline" size="sm" />}>
          Mark these {count} as checked
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark {count} {count === 1 ? "admission" : "admissions"} as checked?</DialogTitle>
            <DialogDescription>
              Only do this after you looked at them. Each one is saved as checked by you today, the same as pressing
              the button on its own page.
            </DialogDescription>
          </DialogHeader>
          {error ? (
            <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
              {error}
            </p>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Not yet
            </Button>
            <Button type="button" disabled={pending} onClick={run}>
              {pending ? "Saving…" : "Mark as checked"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {result ? (
        <span role="status" className="text-sm text-muted-foreground">
          {result}
        </span>
      ) : null}
    </div>
  );
}
