"use client";

import { toast } from "@/lib/toast";
import { useRef, useState, useTransition } from "react";
import { attachPaymentProof } from "@/app/(app)/admissions/[id]/proof-actions";
import { FileDropzone } from "@/components/media/file-dropzone";
import { MAX_DOCUMENT_BYTES, formatBytes } from "@/lib/documents";
import { resizeImageForUpload } from "@/lib/image-resize";
import {
  movePayment,
  recordPayment,
  searchMoveTargets,
  voidPayment,
  type MoveTarget,
} from "@/app/(app)/admissions/[id]/actions";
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
  const [proof, setProof] = useState<File | null>(null);
  const [proofNote, setProofNote] = useState<string | null>(null);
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
      if (!result.ok) {
        setSubmitError(result.error);
        return;
      }
      setReceipt(result.data.receiptNo);
      if (proof === null) return;
      // The payment is saved. A failed upload must not look like a failed payment.
      const prepared = await resizeImageForUpload(proof);
      if (prepared.size > MAX_DOCUMENT_BYTES) {
        setProofNote("The payment is saved, but the proof is over 5 MB. Attach a smaller one from the payment row.");
        return;
      }
      const upload = new FormData();
      upload.set("admissionId", admissionId);
      upload.set("paymentId", result.data.paymentId);
      upload.set("file", prepared);
      const attached = await attachPaymentProof(upload);
      setProofNote(
        attached.ok
          ? "The payment proof is attached."
          : `The payment is saved, but the proof was not attached: ${attached.error} Attach it from the payment row.`,
      );
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setReceipt(null);
          setProof(null);
          setProofNote(null);
        }
      }}
    >
      <DialogTrigger render={<Button />}>Record payment</DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-md">
        {receipt ? (
          <>
            <DialogHeader>
              <DialogTitle>Payment recorded</DialogTitle>
              <DialogDescription>
                Receipt <span className="font-mono">{receipt}</span> is saved on the admission.
              </DialogDescription>
            </DialogHeader>
            {proofNote ? (
              <p role="status" className="text-sm text-muted-foreground">
                {proofNote}
              </p>
            ) : null}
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

            <Field label="Amount (Rs)" htmlFor="amount" required error={errors.amount}>
              <Input
                {...controlProps("amount", errors.amount, true)}
                inputMode="numeric"
                className={MONEY_INPUT}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </Field>
            <Field label="Method" htmlFor="method" required>
              <Select items={METHOD_ITEMS} value={method} onValueChange={(v) => v !== null && setMethod(v)}>
                <SelectTrigger id="method" className="w-full" aria-required>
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
            <Field label="Date" htmlFor="paidOn" required error={errors.paidOn}>
              <Input
                {...controlProps("paidOn", errors.paidOn, true)}
                type="date"
                max={today}
                value={paidOn}
                onChange={(e) => setPaidOn(e.target.value)}
              />
            </Field>
            <Field
              label="Note"
              htmlFor="note"
              required={method === "other"}
              optional={method !== "other"}
              error={errors.note}
            >
              <Textarea
                {...controlProps("note", errors.note, method === "other")}
                rows={2}
                maxLength={300}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </Field>
            <div className="space-y-1.5">
              <p className="text-sm font-medium">
                Payment proof <span className="font-normal text-muted-foreground">(optional)</span>
              </p>
              <FileDropzone
                accept="image/jpeg,image/png,image/webp,application/pdf"
                maxBytes={MAX_DOCUMENT_BYTES}
                label="Drop the payment screenshot here, or click to choose"
                hint={`A photo of the slip or a screenshot. JPG, PNG, WebP or PDF, up to ${formatBytes(MAX_DOCUMENT_BYTES)}.`}
                fileName={proof?.name ?? ""}
                busy={false}
                onSelect={setProof}
                onClear={() => setProof(null)}
              />
            </div>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 size-4 accent-[var(--color-brand-600)]"
                checked={direct}
                onChange={(e) => setDirect(e.target.checked)}
              />
              <span>
                The student paid AIOU directly
                <span className="block text-xs text-muted-foreground">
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
              <Button type="submit" pending={pending}>
                Record payment
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Owner only. Moves a posted payment to another admission, keeping the same receipt number. */
export function MovePayment({
  admissionId,
  studentId,
  paymentId,
  receiptNo,
}: {
  admissionId: string;
  studentId: string;
  paymentId: string;
  receiptNo: string;
}) {
  const [open, setOpen] = useState(false);
  const [targets, setTargets] = useState<MoveTarget[] | null>(null);
  const [target, setTarget] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function load(q: string) {
    startTransition(async () => {
      const result = await searchMoveTargets({
        studentId,
        currentAdmissionId: admissionId,
        query: q,
      });
      if (result.ok) {
        setTargets(result.data.targets);
        setTarget((current) =>
          result.data.targets.some((t) => t.id === current) ? current : (result.data.targets[0]?.id ?? ""),
        );
      } else setError(result.error);
    });
  }

  function openDialog(next: boolean) {
    setOpen(next);
    setError(null);
    setQuery("");
    if (next) load("");
  }

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (target === "") {
      setError("Choose the admission this payment belongs to.");
      return;
    }
    startTransition(async () => {
      const result = await movePayment({ paymentId, fromAdmissionId: admissionId, toAdmissionId: target });
      if (result.ok) {
        setOpen(false);
        toast.success("Payment moved.");
      } else setError(result.error);
    });
  }

  const items = (targets ?? []).map((t) => ({ value: t.id, label: t.label }));

  return (
    <Dialog open={open} onOpenChange={openDialog}>
      <DialogTrigger render={<Button variant="ghost" size="sm" />}>
        Move<span className="sr-only"> {receiptNo}</span>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-md">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Move {receiptNo}</DialogTitle>
            <DialogDescription>
              The payment keeps its receipt number and moves to another admission. Its amount fills that
              admission&apos;s oldest unpaid fees first.
            </DialogDescription>
          </DialogHeader>

          {targets === null ? (
            <p className="text-sm text-muted-foreground">Loading admissions…</p>
          ) : items.length === 0 && query === "" ? (
            <p className="text-sm text-muted-foreground">
              This student has no other admission. Search by student name to move it elsewhere.
            </p>
          ) : (
            <Field label="Move to" htmlFor="move-target" required>
              <Select
                items={items}
                value={target}
                onValueChange={(v) => v !== null && setTarget(v)}
                disabled={pending}
              >
                <SelectTrigger id="move-target" className="w-full" aria-required>
                  <SelectValue placeholder="Choose an admission" />
                </SelectTrigger>
                <SelectContent>
                  {items.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}

          <Field label="Or search another student" htmlFor="move-search" optional>
            <Input
              id="move-search"
              type="search"
              maxLength={80}
              placeholder="Student name"
              value={query}
              onChange={(e) => {
                const value = e.target.value;
                setQuery(value);
                if (searchTimer.current) clearTimeout(searchTimer.current);
                searchTimer.current = setTimeout(() => load(value), 300);
              }}
            />
          </Field>

          {error ? (
            <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
              {error}
            </p>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={target === ""} pending={pending}>
              Move payment
            </Button>
          </DialogFooter>
        </form>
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
      setError("Give a reason for cancelling this payment.");
      return;
    }
    startTransition(async () => {
      const result = await voidPayment({ admissionId, paymentId, reason });
      if (result.ok) {
        setOpen(false);
        toast.success("Payment cancelled.");
      } else setError(result.error);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="ghost" size="sm" />}>
        Cancel<span className="sr-only"> payment {receiptNo}</span>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-md">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Cancel payment {receiptNo}</DialogTitle>
            <DialogDescription>
              The payment stays on the list, crossed out. The fees it paid become unpaid again.
            </DialogDescription>
          </DialogHeader>
          <p className="rounded-lg border border-danger-200 bg-danger-50 px-3 py-2.5 text-sm text-danger-700 dark:text-danger-300">
            This is a money correction. Give a clear reason. It is saved in the change history.
          </p>
          <Field label="Reason" htmlFor="void-reason" required error={error ?? undefined}>
            <Textarea
              {...controlProps("void-reason", error ?? undefined, true)}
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
            <Button type="submit" variant="destructive" pending={pending}>
              Cancel payment
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
