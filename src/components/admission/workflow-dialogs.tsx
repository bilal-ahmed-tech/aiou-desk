"use client";

import { toast } from "@/lib/toast";
import { useState, useTransition } from "react";
import {
  addExtraFee,
  addObjection,
  changeStatus,
  resolveObjection,
  updateCheck,
} from "@/app/(app)/admissions/[id]/workflow-actions";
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
import { ADMISSION_STATUSES, CANCEL_REASONS, type AdmissionStatus } from "@/data/labels";
import { parseMoney } from "@/lib/enrolment";
import type { ActionResult } from "@/lib/result";

/** Runs a server action and keeps its pending and error state. */
function useRun() {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  function run(action: () => Promise<ActionResult>, done: () => void) {
    setError(null);
    start(async () => {
      const result = await action();
      if (result.ok) done();
      else setError(result.error);
    });
  }
  return { error, setError, pending, run };
}

function ErrorLine({ message }: { message: string | null }) {
  return message ? (
    <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
      {message}
    </p>
  ) : null;
}

function Footer({
  onCancel,
  pending,
  label,
  danger = false,
}: {
  onCancel: () => void;
  pending: boolean;
  label: string;
  /** Destructive submits (cancelling an admission) get the danger style. */
  danger?: boolean;
}) {
  return (
    <DialogFooter>
      <Button type="button" variant="outline" onClick={onCancel}>
        Cancel
      </Button>
      <Button type="submit" variant={danger ? "destructive" : "default"} pending={pending}>
        {label}
      </Button>
    </DialogFooter>
  );
}

// ── Status ────────────────────────────────────────────────────────────────

const STATUS_ITEMS = ADMISSION_STATUSES.filter((s) => s.value !== "objection").map((s) => ({
  value: s.value,
  label: s.label,
}));
const REASON_ITEMS = CANCEL_REASONS.map((r) => ({ value: r.value, label: r.label }));

export function ChangeStatus({ admissionId, current }: { admissionId: string; current: AdmissionStatus }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<string>(current === "objection" ? "in_process" : current);
  const [reason, setReason] = useState<string>("");
  const [note, setNote] = useState("");
  const { error, setError, pending, run } = useRun();

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "cancelled" && reason === "") {
      setError("Choose a reason for cancelling.");
      return;
    }
    run(
      () =>
        changeStatus({
          admissionId,
          status,
          cancelReason: status === "cancelled" ? reason : null,
          cancelNote: note,
        }),
      () => {
        setOpen(false);
        toast.success("Status updated.");
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>Change status</DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Change status</DialogTitle>
            <DialogDescription>
              To record an AIOU objection, use Add objection instead. Open objections must be resolved first.
            </DialogDescription>
          </DialogHeader>
          <Field label="Status" htmlFor="status" required>
            <Select items={STATUS_ITEMS} value={status} onValueChange={(v) => v !== null && setStatus(v)}>
              <SelectTrigger id="status" className="w-full" aria-required>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_ITEMS.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          {status === "cancelled" ? (
            <>
              <p className="rounded-lg border border-danger-200 bg-danger-50 px-3 py-2.5 text-sm text-danger-700 dark:text-danger-300">
                Cancelling keeps the record but stops the admission. Payments and fees stay for the books.
              </p>
              <Field label="Reason" htmlFor="reason" required>
                <Select items={REASON_ITEMS} value={reason} onValueChange={(v) => v !== null && setReason(v)}>
                  <SelectTrigger id="reason" className="w-full" aria-required>
                    <SelectValue placeholder="Choose a reason" />
                  </SelectTrigger>
                  <SelectContent>
                    {REASON_ITEMS.map((r) => (
                      <SelectItem key={r.value} value={r.value}>
                        {r.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Note" htmlFor="cancel-note" optional>
                <Textarea id="cancel-note" rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
              </Field>
            </>
          ) : null}
          <ErrorLine message={error} />
          <Footer onCancel={() => setOpen(false)} pending={pending} label="Save status" danger={status === "cancelled"} />
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ── Objections ────────────────────────────────────────────────────────────

export function AddObjection({ admissionId, today }: { admissionId: string; today: string }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [date, setDate] = useState(today);
  const [dateError, setDateError] = useState<string | undefined>(undefined);
  const { error, setError, pending, run } = useRun();

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (note.trim() === "") {
      setError("Write what AIOU objected to.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today) {
      setDateError("Choose today or an earlier date.");
      document.getElementById("objection-date")?.focus();
      return;
    }
    setDateError(undefined);
    run(
      () => addObjection({ admissionId, note, objectedOn: date }),
      () => {
        setOpen(false);
        toast.success("Objection added.");
        setNote("");
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>Add objection</DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Add objection</DialogTitle>
            <DialogDescription>The admission moves to Objection until every objection is resolved.</DialogDescription>
          </DialogHeader>
          <Field label="What did AIOU object to?" htmlFor="objection-note" required>
            <Textarea id="objection-note" rows={3} maxLength={500} aria-required value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <Field label="Date" htmlFor="objection-date" required error={dateError}>
            <Input {...controlProps("objection-date", dateError, true)} type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <ErrorLine message={error} />
          <Footer onCancel={() => setOpen(false)} pending={pending} label="Add objection" />
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ResolveObjection({ admissionId, objectionId }: { admissionId: string; objectionId: string }) {
  const [open, setOpen] = useState(false);
  const [resolution, setResolution] = useState<"fixed" | "not_fixed">("fixed");
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState<string | undefined>(undefined);
  const { error, pending, run } = useRun();

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (note.trim().length < 3) {
      setNoteError("Write a short note on how it ended.");
      document.getElementById(`resolve-note-${objectionId}`)?.focus();
      return;
    }
    setNoteError(undefined);
    run(
      () => resolveObjection({ admissionId, objectionId, resolution, note }),
      () => {
        setOpen(false);
        toast.success("Objection closed.");
        setNote("");
        setResolution("fixed");
      },
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setNoteError(undefined);
      }}
    >
      <DialogTrigger render={<Button variant="ghost" size="sm" />}>Close objection</DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Close this objection</DialogTitle>
            <DialogDescription>
              An objection cannot stay open for ever. Say how it ended. The note is kept with the admission.
            </DialogDescription>
          </DialogHeader>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-foreground">How did it end?</legend>
            {(
              [
                { value: "fixed", label: "It was fixed", hint: "The problem was sorted out." },
                {
                  value: "not_fixed",
                  label: "It could not be fixed",
                  hint: "Close it anyway. If the admission should stop, cancel the admission afterwards.",
                },
              ] as const
            ).map((choice) => (
              <label
                key={choice.value}
                className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border px-3 py-2.5 has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50 dark:has-[:checked]:bg-brand-500/10"
              >
                <input
                  type="radio"
                  name={`resolution-${objectionId}`}
                  value={choice.value}
                  checked={resolution === choice.value}
                  onChange={() => setResolution(choice.value)}
                  className="mt-1 size-4 accent-[var(--color-brand-600)]"
                />
                <span className="text-sm">
                  <span className="block font-medium text-foreground">{choice.label}</span>
                  <span className="block text-muted-foreground">{choice.hint}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <Field label="Note" htmlFor={`resolve-note-${objectionId}`} required error={noteError}>
            <Textarea
              {...controlProps(`resolve-note-${objectionId}`, noteError, true)}
              rows={3}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="For example: new CNIC copy sent and accepted."
            />
          </Field>
          <ErrorLine message={error} />
          <Footer onCancel={() => setOpen(false)} pending={pending} label="Close objection" />
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ── Checks ────────────────────────────────────────────────────────────────

export function CheckControls({
  admissionId,
  needsCheck,
  checked,
  owner,
}: {
  admissionId: string;
  needsCheck: boolean;
  checked: boolean;
  owner: boolean;
}) {
  const { error, pending, run } = useRun();
  const go = (action: "ask" | "clear" | "done") =>
    run(() => updateCheck({ admissionId, action }), () => undefined);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {needsCheck && !checked && owner ? (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => go("done")}>
          Mark checked
        </Button>
      ) : null}
      {needsCheck ? (
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => go("clear")}>
          Remove check request
        </Button>
      ) : (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => go("ask")}>
          Ask for a check
        </Button>
      )}
      <ErrorLine message={error} />
    </div>
  );
}

// ── Extra fee ─────────────────────────────────────────────────────────────

export function AddExtraFee({ admissionId, owner }: { admissionId: string; owner: boolean }) {
  const [open, setOpen] = useState(false);
  const [description, setDescription] = useState("");
  const [fee, setFee] = useState("");
  const [aiou, setAiou] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { error, pending, run } = useRun();

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const found: Record<string, string> = {};
    const studentFee = parseMoney(fee);
    const aiouFee = aiou.trim() === "" ? null : parseMoney(aiou);
    if (description.trim() === "") found.description = "Write what the fee is for.";
    if (studentFee === null) found.fee = "Enter the fee.";
    if (aiou.trim() !== "" && aiouFee === null) found.aiou = "Enter a whole number.";
    if (dueDate !== "" && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) found.dueDate = "Choose a date.";
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first !== undefined || studentFee === null) {
      if (first) document.getElementById(first)?.focus();
      return;
    }
    run(
      () =>
        addExtraFee({
          admissionId,
          description,
          studentFee,
          aiouFee: owner ? aiouFee : null,
          dueDate: dueDate === "" ? null : dueDate,
        }),
      () => {
        setOpen(false);
        toast.success("Fee added.");
        setDescription("");
        setFee("");
        setAiou("");
        setDueDate("");
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>Add extra fee</DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Add extra fee</DialogTitle>
            <DialogDescription>For a one-off charge such as a late fee. Discounts do not apply to it.</DialogDescription>
          </DialogHeader>
          <Field label="What is it for?" htmlFor="description" required error={errors.description}>
            <Input {...controlProps("description", errors.description, true)} maxLength={120} value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
          <Field label="Student fee (Rs)" htmlFor="fee" required error={errors.fee}>
            <Input {...controlProps("fee", errors.fee, true)} inputMode="numeric" className={MONEY_INPUT} value={fee} onChange={(e) => setFee(e.target.value)} />
          </Field>
          {owner ? (
            <Field label="AIOU fee (Rs)" htmlFor="aiou" optional error={errors.aiou}>
              <Input {...controlProps("aiou", errors.aiou)} inputMode="numeric" className={MONEY_INPUT} value={aiou} onChange={(e) => setAiou(e.target.value)} />
            </Field>
          ) : null}
          <Field label="Due date" htmlFor="due-date" optional error={errors.dueDate}>
            <Input {...controlProps("due-date", errors.dueDate)} type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </Field>
          <ErrorLine message={error} />
          <Footer onCancel={() => setOpen(false)} pending={pending} label="Add fee" />
        </form>
      </DialogContent>
    </Dialog>
  );
}
