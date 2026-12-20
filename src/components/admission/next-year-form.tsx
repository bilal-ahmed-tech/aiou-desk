"use client";

import type { TermsPerYear } from "@/data/programmes";
import { termTitle } from "@/lib/terms";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { addNextYear } from "@/app/(app)/admissions/[id]/next-year/actions";
import { MONEY_INPUT, RequiredMark, controlProps } from "@/components/ui/field";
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
  terms,
  labels,
  previousStudent,
  previousAiou,
  semestersLeftAfter,
}: {
  role: UserRole;
  admissionId: string;
  firstSemester: number;
  terms: TermsPerYear;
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
      <div role="status" className="max-w-xl space-y-4 rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgb(15_23_42/0.05)] dark:shadow-[0_1px_2px_rgb(0_0_0/0.4)]">
        <h2 className="text-base font-semibold">Next year added</h2>
        <p className="text-sm text-muted-foreground">
          The fees are on the admission now.
          {semestersLeftAfter > 0 ? " The dashboard will remind you again before the following year." : ""}
        </p>
        <Button render={<Link href="/dashboard" />} nativeButton={false}>Back to the dashboard</Button>
      </div>
    );
  }

  const total = state.studentFees
    .slice(0, count)
    .reduce((sum, fee) => sum + (parseMoney(fee) ?? 0), 0);

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      noValidate
      className="max-w-xl space-y-4 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgb(15_23_42/0.05)] sm:p-5 dark:shadow-[0_1px_2px_rgb(0_0_0/0.4)]"
    >
      <p className="text-sm text-muted-foreground">
        The fields start from last year&apos;s fees. Change them if the fee has changed.
        {owner ? " Leave the AIOU fee empty to copy it from last year; it stays unconfirmed until you enter it." : ""}
      </p>

      <div className="space-y-2">
        <div
          className={`hidden gap-3 text-xs font-medium text-muted-foreground sm:grid ${
            owner ? "sm:grid-cols-[6rem_minmax(0,1fr)_minmax(0,1fr)]" : "sm:grid-cols-[6rem_minmax(0,1fr)]"
          }`}
        >
          <span>{termTitle(terms)}</span>
          <span>
            Student fee <span className="whitespace-nowrap">(Rs)<RequiredMark /></span>
          </span>
          {owner ? <span>AIOU fee (Rs)</span> : null}
        </div>
        {labels.map((label, index) => (
          <div
            key={label}
            className={`grid items-start gap-2 border-b border-border pb-3 last:border-0 last:pb-0 sm:gap-3 sm:border-0 sm:pb-0 ${owner ? "grid-cols-2 sm:grid-cols-[6rem_minmax(0,1fr)_minmax(0,1fr)]" : "grid-cols-1 sm:grid-cols-[6rem_minmax(0,1fr)]"}`}
          >
            <div className={`sm:pt-2.5 ${owner ? "col-span-2 sm:col-span-1" : ""}`}>
              <p className="text-sm font-medium">{termTitle(terms)} {firstSemester + index}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
            <div className="space-y-1">
              <span aria-hidden="true" className="block text-xs text-muted-foreground sm:hidden">
                Student fee (Rs)
              </span>
              <Input
                {...controlProps(`studentFee${index}`, errors[`studentFee${index}`], true)}
                aria-label={`Student fee, ${termTitle(terms).toLowerCase()} ${firstSemester + index}`}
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
                <span aria-hidden="true" className="block text-xs text-muted-foreground sm:hidden">
                  AIOU fee (Rs)
                </span>
                <Input
                  {...controlProps(`aiouFee${index}`, errors[`aiouFee${index}`])}
                  aria-label={`AIOU fee, ${termTitle(terms).toLowerCase()} ${firstSemester + index}`}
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

      <p className="flex items-center justify-between border-t border-border pt-3 text-sm">
        <span className="text-muted-foreground">Fee for this year</span>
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
        <Button variant="outline" render={<Link href="/dashboard" />} nativeButton={false}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
