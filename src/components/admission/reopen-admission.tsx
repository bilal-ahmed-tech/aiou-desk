"use client";

import { toast } from "@/lib/toast";
import { useState, useTransition } from "react";
import { changeStatus } from "@/app/(app)/admissions/[id]/workflow-actions";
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
import { InlineError } from "@/components/ui/alert";

/** Owner only: puts a cancelled admission back to "In process". Payments and fees were never touched. */
export function ReopenAdmission({ admissionId }: { admissionId: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function reopen() {
    setError(null);
    start(async () => {
      const result = await changeStatus({ admissionId, status: "in_process", cancelReason: null, cancelNote: "" });
      if (result.ok) {
        setOpen(false);
        toast.success("Admission reopened.");
      }
      else setError(result.error);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setError(null);
      }}
    >
      <DialogTrigger render={<Button variant="outline" size="sm" />}>Reopen</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reopen this admission?</DialogTitle>
          <DialogDescription>
            It goes back to In process. Fees, payments and notes are exactly as they were. The cancel reason is
            cleared, and it stays in the change history.
          </DialogDescription>
        </DialogHeader>
        {error ? (
          <InlineError>
            {error}
          </InlineError>
        ) : null}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Keep it cancelled
          </Button>
          <Button type="button" onClick={reopen} pending={pending}>
            Reopen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
