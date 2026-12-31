"use client";

import { toast } from "@/lib/toast";
import { useState, useTransition } from "react";
import { CalendarClock } from "lucide-react";
import { setFeeDueDate } from "@/app/(app)/admissions/[id]/fee-actions";
import { Field, controlProps } from "@/components/ui/field";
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
import { Input } from "@/components/ui/input";

/** Set, change or clear the date the student promised to pay the rest by. */
export function FeeDueDate({
  admissionId,
  feeItemId,
  label,
  current,
  today,
}: {
  admissionId: string;
  feeItemId: string;
  label: string;
  current: string | null;
  today: string;
}) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(current ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function save(date: string | null) {
    setError(null);
    start(async () => {
      const result = await setFeeDueDate({ admissionId, feeItemId, dueDate: date });
      if (result.ok) {
        setOpen(false);
        toast.success("Due date saved.");
      }
      else setError(result.error);
    });
  }

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (value === "") return setError("Pick a date, or press Clear date.");
    save(value);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setValue(current ?? "");
          setError(null);
        }
      }}
    >
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="xs"
            className="h-6 px-1.5 text-xs text-muted-foreground"
            aria-label={`${current === null ? "Set" : "Change"} pay-by date, ${label}`}
          />
        }
      >
        <CalendarClock aria-hidden="true" className="size-3.5" />
        {current === null ? "Set pay-by date" : "Change"}
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Pay the rest by, {label}</DialogTitle>
            <DialogDescription>
              The date the student promised to pay what is left. It prints on the voucher, and the dashboard lists the
              balance as overdue once the date passes.
            </DialogDescription>
          </DialogHeader>
          <Field label="Pay by" htmlFor="fee-due-date" error={error ?? undefined}>
            <Input
              {...controlProps("fee-due-date", error ?? undefined, false)}
              type="date"
              min={today}
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </Field>
          <DialogFooter>
            {current !== null ? (
              <Button type="button" variant="ghost" disabled={pending} onClick={() => save(null)}>
                Clear date
              </Button>
            ) : null}
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" pending={pending}>
              Save date
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
