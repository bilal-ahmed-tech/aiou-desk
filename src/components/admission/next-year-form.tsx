"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { addNextYear } from "@/app/(app)/admissions/[id]/next-year/actions";
import { MONEY_INPUT, controlProps } from "@/components/enrolment/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { UserRole } from "@/data/labels";
import { formatRupees } from "@/lib/format";
import { toNextYearInput, validateNextYear, type NextYearState } from "@/lib/next-year";
import { parseMoney, type Errors } from "@/lib/enrolment";

/** Fees for the next year of one admission. The fields start from the last year's fees. */
export function NextYearForm({
  role,
  admissionId,
  firstSemester,
  labels,
  previousStudent,
  previousAiou,
  semestersLeftAfter,
}: {
  role: UserRole;
  admissionId: string;
  firstSemester: number;
  labels: readonly string[];
  previousStudent: readonly string[];
  previousAiou: readonly string[];
  semestersLeftAfter: number;
}) {
  const count = labels.length;
  const owner = role === "owner";
  const fallback = previousStudent[previousStudent.length - 1] ?? "";
  const [state, setState] = useState<NextYearState>({
    studentFees: Array.from({ length: count }, (_, i) => previousStudent[i] ?? fallback),
    aiouFees: Array.from({ length: count }, () => ""),
  });
  const [errors, setErrors] = useState<Errors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  function setFee(key: keyof NextYearState, index: number, value: string) {
    setState((current) => {
      const next = [...current[key]];
      next[index] = value;
      return { ...current, [key]: next };
    });
  }

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    const found = validateNextYear(state, count, role);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first !== undefined) {
      formRef.current?.querySelector<HTMLElement>(`#${first}`)?.focus();
      return;
    }
    startTransition(async () => {
      const result = await addNextYear(toNextYearInput(admissionId, state, count, role));
      if (result.ok) setSaved(true);
      else setSubmitError(result.error);
    });
  }

  if (saved) {
    return (
      <div role="status" className="space-y-4 rounded-lg border border-neutral-200 bg-card p-5">
        <h2 className="text-base font-semibold">Next year added</h2>
        <p className="text-sm text-neutral-600">
          The fees are on the admission now.
          {semestersLeftAfter > 0 ? " The dashboard will remind you again before the following year." : ""}
        </p>
        <Button render={<Link href="/" />}>Back to the dashboard</Button>
      </div>
    );
  }

  const total = state.studentFees
    .slice(0, count)
    .reduce((sum, fee) => sum + (parseMoney(fee) ?? 0), 0);

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="max-w-xl space-y-4">
      <p className="text-sm text-neutral-600">
        The fields start from last year&apos;s fees. Change them if the fee has changed.
        {owner ? " Leave the AIOU fee empty to copy it from last year; it stays unconfirmed until you enter it." : ""}
      </p>

      <div className="space-y-2">
        <div
          className={`grid gap-3 text-xs font-medium text-neutral-600 ${
            owner ? "grid-cols-[6rem_1fr_1fr]" : "grid-cols-[6rem_1fr]"
          }`}
        >
          <span>Semester</span>
          <span className="text-right">Student fee (Rs)</span>
          {owner ? <span className="text-right">AIOU fee (Rs)</span> : null}
        </div>
        {labels.map((label, index) => (
          <div
            key={label}
            className={`grid items-start gap-3 ${owner ? "grid-cols-[6rem_1fr_1fr]" : "grid-cols-[6rem_1fr]"}`}
          >
            <div className="pt-2.5">
              <p className="text-sm font-medium">Semester {firstSemester + index}</p>
              <p className="text-xs text-neutral-600">{label}</p>
            </div>
            <div className="space-y-1">
              <Input
                {...controlProps(`studentFee${index}`, errors[`studentFee${index}`])}
                aria-label={`Student fee, semester ${firstSemester + index}`}
                inputMode="numeric"
                className={MONEY_INPUT}
                value={state.studentFees[index] ?? ""}
                onChange={(event) => setFee("studentFees", index, event.target.value)}
              />
              {errors[`studentFee${index}`] ? (
                <p id={`studentFee${index}-error`} role="alert" className="text-xs text-danger-700 dark:text-danger-300">
                  {errors[`studentFee${index}`]}
                </p>
              ) : null}
            </div>
            {owner ? (
              <div className="space-y-1">
                <Input
                  {...controlProps(`aiouFee${index}`, errors[`aiouFee${index}`])}
                  aria-label={`AIOU fee, semester ${firstSemester + index}`}
                  inputMode="numeric"
                  className={MONEY_INPUT}
                  placeholder={previousAiou[index] ?? previousAiou[previousAiou.length - 1] ?? ""}
                  value={state.aiouFees[index] ?? ""}
                  onChange={(event) => setFee("aiouFees", index, event.target.value)}
                />
                {errors[`aiouFee${index}`] ? (
                  <p id={`aiouFee${index}-error`} role="alert" className="text-xs text-danger-700 dark:text-danger-300">
                    {errors[`aiouFee${index}`]}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        ))}
      </div>

      {errors.aiouFees ? (
        <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
          {errors.aiouFees}
        </p>
      ) : null}

      <p className="flex items-center justify-between border-t border-neutral-200 pt-3 text-sm">
        <span className="text-neutral-600">Fee for this year</span>
        <span className="font-mono font-medium tabular-nums">{formatRupees(total)}</span>
      </p>

      {submitError ? (
        <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
          {submitError}
        </p>
      ) : null}

      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Add next year"}
        </Button>
        <Button variant="outline" render={<Link href="/" />}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
