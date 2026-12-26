"use client";

import { useState, useTransition } from "react";
import { saveDeadlines } from "@/app/(app)/settings/deadline-actions";
import { Button } from "@/components/ui/button";
import { Field, controlProps } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export interface SessionDatesValue {
  session: string;
  label: string;
  admissionsCloseOn: string;
  feesCloseOn: string;
}

function Row({ value }: { value: SessionDatesValue }) {
  const [admissions, setAdmissions] = useState(value.admissionsCloseOn);
  const [fees, setFees] = useState(value.feesCloseOn);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const id = `dates-${value.session}`;

  function save(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    start(async () => {
      const result = await saveDeadlines({ session: value.session, admissionsCloseOn: admissions, feesCloseOn: fees });
      setMessage(result.ok ? { ok: true, text: "Saved." } : { ok: false, text: result.error });
    });
  }

  return (
    <form onSubmit={save} noValidate className="space-y-3">
      <h3 className="text-sm font-medium">{value.label}</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Admissions close on" htmlFor={`${id}-adm`} optional>
          <Input {...controlProps(`${id}-adm`, undefined, false)} type="date" value={admissions} onChange={(e) => setAdmissions(e.target.value)} />
        </Field>
        <Field label="Fee payment closes on" htmlFor={`${id}-fee`} optional>
          <Input {...controlProps(`${id}-fee`, undefined, false)} type="date" value={fees} onChange={(e) => setFees(e.target.value)} />
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Saving…" : "Save dates"}
        </Button>
        {message ? (
          <span role={message.ok ? "status" : "alert"} className={message.ok ? "text-sm text-muted-foreground" : "text-sm text-danger-700 dark:text-danger-300"}>
            {message.text}
          </span>
        ) : null}
      </div>
    </form>
  );
}

/** Owner only: the last dates AIOU announced. The dashboard warns when one is within 30 days. */
export function SessionDates({ values }: { values: SessionDatesValue[] }) {
  return (
    <section
      aria-labelledby="session-dates-title"
      className="max-w-xl space-y-5 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgb(15_23_42/0.05)] sm:p-5 dark:shadow-[0_1px_2px_rgb(0_0_0/0.4)]"
    >
      <div>
        <h2 id="session-dates-title" className="text-sm font-semibold">
          AIOU last dates
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Type the dates from the AIOU notice. The dashboard shows a reminder when a date is 30 days away or less.
        </p>
      </div>
      {values.map((v) => (
        <Row key={v.session} value={v} />
      ))}
    </section>
  );
}
