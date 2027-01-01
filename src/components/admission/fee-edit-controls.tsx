"use client";

import { toast } from "@/lib/toast";
import { useState, useTransition } from "react";
import { updateDiscount, updateFee } from "@/app/(app)/admissions/[id]/fee-actions";
import { Field, MONEY_INPUT, controlProps } from "@/components/ui/field";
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
import { parseMoney } from "@/lib/enrolment";
import { InlineError } from "@/components/ui/alert";
import { Choice } from "@/components/ui/choice";

export function EditFee({
  admissionId,
  feeItemId,
  label,
  current,
}: {
  admissionId: string;
  feeItemId: string;
  label: string;
  current: number;
}) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(String(current));
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = parseMoney(value);
    if (amount === null) return setError("Enter the fee as a whole number.");
    setError(null);
    start(async () => {
      const result = await updateFee({ admissionId, feeItemId, studentFee: amount });
      if (result.ok) {
        setOpen(false);
        toast.success("Fee updated.");
      }
      else setError(result.error);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="ghost" size="sm" aria-label={`Edit fee, ${label}`} />}>Edit</DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Edit fee, {label}</DialogTitle>
            <DialogDescription>What the student pays for this fee. The change is logged.</DialogDescription>
          </DialogHeader>
          <Field label="Student fee" htmlFor="fee-amount" required error={error ?? undefined}>
            <Input {...controlProps("fee-amount", error ?? undefined, true)} className={MONEY_INPUT} inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" pending={pending}>Save fee</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function EditDiscount({
  admissionId,
  type,
  value,
}: {
  admissionId: string;
  type: "fixed" | "percent" | null;
  value: number;
}) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<"none" | "fixed" | "percent">(type ?? "none");
  const [amount, setAmount] = useState(value > 0 ? String(value) : "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = kind === "none" ? 0 : parseMoney(amount);
    if (parsed === null) return setError("Enter the discount as a whole number.");
    setError(null);
    start(async () => {
      const result = await updateDiscount({ admissionId, type: kind, value: parsed });
      if (result.ok) {
        setOpen(false);
        toast.success("Discount updated.");
      }
      else setError(result.error);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>Change discount</DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Discount</DialogTitle>
            <DialogDescription>It comes off the first fee first. The balance is worked out again.</DialogDescription>
          </DialogHeader>
          <fieldset className="space-y-2">
            <legend className="sr-only">Discount type</legend>
            {(["none", "fixed", "percent"] as const).map((k) => (
              <Choice
                key={k}
                type="radio"
                name="discount-kind"
                label={k === "none" ? "No discount" : k === "fixed" ? "A fixed amount (Rs)" : "A percent of the fees"}
                checked={kind === k}
                onChange={() => setKind(k)}
              />
            ))}
          </fieldset>
          {kind === "none" ? null : (
            <Field label={kind === "percent" ? "Percent" : "Amount"} htmlFor="discount-amount" required error={error ?? undefined}>
              <Input {...controlProps("discount-amount", error ?? undefined, true)} className={MONEY_INPUT} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </Field>
          )}
          {kind === "none" && error ? <InlineError>{error}</InlineError> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" pending={pending}>Save discount</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
