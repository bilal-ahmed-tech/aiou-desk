"use client";

import { toast } from "@/lib/toast";
import { useState, useTransition } from "react";
import { recordRefund, voidRefund } from "@/app/(app)/admissions/[id]/refund-actions";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PAYMENT_METHODS } from "@/data/payment-methods";
import { parseMoney } from "@/lib/enrolment";

const ITEMS = PAYMENT_METHODS.map((m) => ({ value: m.value, label: m.label }));

export function RecordRefund({ admissionId, today }: { admissionId: string; today: string }) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const [date, setDate] = useState(today);
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const found: Record<string, string> = {};
    const value = parseMoney(amount);
    if (value === null || value < 1) found.refundAmount = "Enter the amount.";
    if (method === "other" && note.trim() === "") found.refundNote = "Write a note when the method is Other.";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today) found.refundDate = "Choose today or an earlier date.";
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first !== undefined || value === null) {
      if (first) document.getElementById(first)?.focus();
      return;
    }
    setSubmitError(null);
    start(async () => {
      const result = await recordRefund({ admissionId, amount: value, method, returnedOn: date, note });
      if (result.ok) {
        setOpen(false);
        toast.success("Refund recorded.");
        setAmount("");
        setNote("");
      } else setSubmitError(result.error);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>Return money</DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Return money to the student</DialogTitle>
            <DialogDescription>It cannot be more than the student has paid beyond the fees.</DialogDescription>
          </DialogHeader>
          <Field label="Amount (Rs)" htmlFor="refundAmount" required error={errors.refundAmount}>
            <Input {...controlProps("refundAmount", errors.refundAmount, true)} inputMode="numeric" className={MONEY_INPUT} value={amount} onChange={(e) => setAmount(e.target.value)} />
          </Field>
          <Field label="Method" htmlFor="refund-method" required>
            <Select items={ITEMS} value={method} onValueChange={(v) => v !== null && setMethod(v)}>
              <SelectTrigger id="refund-method" className="w-full" aria-required>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ITEMS.map((m) => (
                  <SelectItem key={m.value} value={m.value}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Date" htmlFor="refund-date" required error={errors.refundDate}>
            <Input {...controlProps("refund-date", errors.refundDate, true)} type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Note" htmlFor="refundNote" required={method === "other"} optional={method !== "other"} error={errors.refundNote}>
            <Textarea {...controlProps("refundNote", errors.refundNote, method === "other")} rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          {submitError ? (
            <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
              {submitError}
            </p>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" pending={pending}>
              Record refund
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function VoidRefund({ admissionId, refundId }: { admissionId: string; refundId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (reason.trim().length < 3) return setError("Give a reason.");
    start(async () => {
      const result = await voidRefund({ admissionId, refundId, reason });
      if (result.ok) {
        setOpen(false);
        toast.success("Refund cancelled.");
      }
      else setError(result.error);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="ghost" size="sm" />}>Cancel</DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Cancel this refund</DialogTitle>
            <DialogDescription>The money counts as kept by the office again.</DialogDescription>
          </DialogHeader>
          <p className="rounded-lg border border-danger-200 bg-danger-50 px-3 py-2.5 text-sm text-danger-700 dark:text-danger-300">
            Cancelling a refund changes the money records. Give a clear reason. It is saved in the change history.
          </p>
          <Field label="Reason" htmlFor="void-refund-reason" required error={error ?? undefined}>
            <Textarea {...controlProps("void-refund-reason", error ?? undefined, true)} rows={2} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Keep refund
            </Button>
            <Button type="submit" variant="destructive" pending={pending}>
              Cancel refund
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
