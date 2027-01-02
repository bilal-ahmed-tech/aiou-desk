"use client";

import { useOptimistic, useState, useTransition } from "react";
import { addFollowUp, completeFollowUp } from "@/app/(app)/admissions/[id]/follow-up-actions";
import { Button } from "@/components/ui/button";
import { Field, controlProps } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InlineError } from "@/components/ui/alert";

/** One short line: what happened or was promised, and optionally the day to look at it again. */
export function AddFollowUp({ admissionId, today }: { admissionId: string; today: string }) {
  const [note, setNote] = useState("");
  const [dueOn, setDueOn] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    start(async () => {
      const result = await addFollowUp({ admissionId, note, dueOn });
      if (result.ok) {
        setNote("");
        setDueOn("");
      } else setError(result.error);
    });
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <Field label="Note" htmlFor="follow-note" error={error ?? undefined}>
        <Input
          {...controlProps("follow-note", error ?? undefined, true)}
          maxLength={500}
          placeholder="For example: called, will pay on Friday"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Remind me on" htmlFor="follow-due" optional>
          <Input
            {...controlProps("follow-due", undefined, false)}
            type="date"
            min={today}
            value={dueOn}
            onChange={(e) => setDueOn(e.target.value)}
          />
        </Field>
        <Button type="submit" size="sm" pending={pending}>
          Add note
        </Button>
      </div>
    </form>
  );
}

export function DoneFollowUp({ admissionId, followUpId }: { admissionId: string; followUpId: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // It reads "Done" the moment it is pressed, and goes back if the save is refused.
  const [done, setDone] = useOptimistic(false);
  return (
    <span className="inline-flex flex-col items-end">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() =>
          start(async () => {
            setError(null);
            setDone(true);
            const result = await completeFollowUp({ admissionId, followUpId });
            if (!result.ok) setError(result.error);
          })
        }
        pending={pending}
        disabled={done}
      >
        {done ? "Done" : "Mark done"}
      </Button>
      {error ? (
        <InlineError as="span" size="xs">
          {error}
        </InlineError>
      ) : null}
    </span>
  );
}
