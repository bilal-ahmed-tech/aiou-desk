"use client";

import { useState, useTransition } from "react";
import { recordPayment, voidPayment } from "@/app/(app)/admissions/[id]/actions";
import { Field, MONEY_INPUT, controlProps } from "@/components/enrolment/field";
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

const METHOD_ITEMS = PAYMENT_METHODS.map((m) => ({ value: m.value, label: m.label }));

export function RecordPayment({
  admissionId,
  today,
  balance,
}: {
  admissionId: string;
  /** "2026-12-09", worked out on the server so the date matches Pakistan. */
  today: string;
  balance: number;
}) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(balance > 0 ? String(balance) : "");
  const [method, setMethod] = useState<string>("cash");
  const [paidOn, setPaidOn] = useState(today);
  const [note, setNote] = useState("");
  const [direct, setDirect] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    const found: Record<string, string> = {};
    const value = parseMoney(amount);
    if (value === null || value < 1) found.amount = "Enter the amount.";
    if (method === "other" && note.trim() === "") found.note = "Write a note when the method is Other.";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(paidOn) || paidOn > today) found.paidOn = "Choose today or an earlier date.";
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first !== undefined || value === null) {
      if (first) document.getElementById(first)?.focus();
      return;
    }
    startTransition(async () => {
      const result = await recordPayment({
        admissionId,
        amount: value,
        method,
        paidOn,
        note: note.trim(),
        paidDirectToAiou: direct,
      });
      if (result.ok) setReceipt(result.data.receiptNo);
      else setSubmitError(result.error);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setReceipt(null);
      }}
    >
      <DialogTrigger render={<Button />}>Record payment</DialogTrigger>
      <DialogContent>
        {receipt ? (
          <>
            <DialogHeader>
              <DialogTitle>Payment recorded</DialogTitle>
              <DialogDescription>
                Receipt <span className="font-mono">{receipt}</span> is saved on the admission.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button onClick={() => setOpen(false)}>Done</Button>
            </DialogFooter>
          </>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-4">
            <DialogHeader>
              <DialogTitle>Record payment</DialogTitle>
              <DialogDescription>
                It fills the oldest unpaid fee first. Anything extra is kept as credit.
              </DialogDescription>
            </DialogHeader>

            <Field label="Amount (Rs)" htmlFor="amount" error={errors.amount}>
              <Input
                {...controlProps("amount", errors.amount)}
                inputMode="numeric"
                className={MONEY_INPUT}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </Field>
            <Field label="Method" htmlFor="method">
              <Select items={METHOD_ITEMS} value={method} onValueChange={(v) => v !== null && setMethod(v)}>
                <SelectTrigger id="method" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {METHOD_ITEMS.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Date" htmlFor="paidOn" error={errors.paidOn}>
              <Input
                {...controlProps("paidOn", errors.paidOn)}
                type="date"
                max={today}
                value={paidOn}
                onChange={(e) => setPaidOn(e.target.value)}
              />
            </Field>
            <Field label="Note" htmlFor="note" optional={method !== "other"} error={errors.note}>
              <Textarea
                {...controlProps("note", errors.note)}
                rows={2}
                maxLength={300}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </Field>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 size-4 accent-[var(--color-brand-600)]"
                checked={direct}
                onChange={(e) => setDirect(e.target.checked)}
              />
              <span>
                The student paid AIOU directly
                <span className="block text-xs text-neutral-600">
                  It counts toward what the student has paid, but it is not money the office received.
                </span>
              </span>
            </label>

            {submitError ? (
              <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
                {submitError}
              </p>
            ) : null}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? "Saving…" : "Record payment"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Owner only. The server and the database refuse anyone else. */
export function VoidPayment({
  admissionId,
  paymentId,
  receiptNo,
}: {
  admissionId: string;
  paymentId: string;
  receiptNo: string;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (reason.trim().length < 3) {
      setError("Give a reason for voiding this payment.");
      return;
    }
    startTransition(async () => {
      const result = await voidPayment({ admissionId, paymentId, reason });
      if (result.ok) setOpen(false);
      else setError(result.error);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="ghost" size="sm" />}>
        Void<span className="sr-only"> {receiptNo}</span>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Void {receiptNo}</DialogTitle>
            <DialogDescription>
              The payment stays on the list, crossed out. The fees it paid become unpaid again.
            </DialogDescription>
          </DialogHeader>
          <Field label="Reason" htmlFor="void-reason" error={error ?? undefined}>
            <Textarea
              {...controlProps("void-reason", error ?? undefined)}
              rows={2}
              maxLength={300}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Keep payment
            </Button>
            <Button type="submit" variant="destructive" disabled={pending}>
              {pending ? "Voiding…" : "Void payment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
