"use client";

import { useState, useTransition } from "react";
import { confirmAiouFee } from "@/app/(app)/admissions/[id]/aiou-fee-actions";
import { MONEY_INPUT } from "@/components/enrolment/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { parseMoney } from "@/lib/enrolment";

export function ConfirmAiouFee({
  admissionId,
  feeItemId,
  label,
  fee,
  confirmed,
}: {
  admissionId: string;
  feeItemId: string;
  label: string;
  fee: number | null;
  confirmed: boolean;
}) {
  const [value, setValue] = useState(fee === null ? "" : String(fee));
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const changed = fee === null || value !== String(fee);

  function save() {
    const amount = parseMoney(value);
    if (amount === null) return setError("Enter a whole number.");
    setError(null);
    start(async () => {
      const result = await confirmAiouFee({ admissionId, feeItemId, aiouFee: amount });
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <li className="space-y-1.5 px-4 py-3 text-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium">{label}</p>
          <p className="text-xs text-neutral-600">
            {fee === null ? "Not entered" : confirmed && !changed ? "Confirmed" : "Not confirmed yet"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Input
            aria-label={`AIOU fee, ${label}`}
            inputMode="numeric"
            className={`${MONEY_INPUT} w-28`}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <Button size="sm" variant="outline" disabled={pending || (confirmed && !changed)} onClick={save}>
            {pending ? "Saving…" : changed ? "Save and confirm" : "Confirm"}
          </Button>
        </div>
      </div>
      {error ? (
        <p role="alert" className="text-xs text-danger-700 dark:text-danger-300">
          {error}
        </p>
      ) : null}
    </li>
  );
}
