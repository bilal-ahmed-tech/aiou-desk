"use client";

import { toast } from "@/lib/toast";
import { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { addEntry, voidEntry } from "@/app/(app)/ledger/actions";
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
import { parseMoney } from "@/lib/enrolment";
import type { LedgerCategory, LedgerKind } from "@/lib/ledger";

export function AddEntry({ categories, today }: { categories: LedgerCategory[]; today: string }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<LedgerKind>("expense");
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today);
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const choices = categories.filter((c) => c.kind === kind).map((c) => ({ value: c.id, label: c.name }));
  const kindItems = [
    { value: "expense", label: "Expense" },
    { value: "income", label: "Other income" },
  ];

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const found: Record<string, string> = {};
    const value = parseMoney(amount);
    if (categoryId === "") found.category = "Choose a category.";
    if (value === null || value < 1) found.amount = "Enter the amount.";
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first !== undefined || value === null) {
      if (first) document.getElementById(first)?.focus();
      return;
    }
    setSubmitError(null);
    start(async () => {
      const result = await addEntry({ kind, categoryId, amount: value, entryDate: date, note });
      if (result.ok) {
        setOpen(false);
        toast.success("Entry added.");
        setAmount("");
        setNote("");
      } else setSubmitError(result.error);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <Plus aria-hidden="true" />
        Add entry
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Add entry</DialogTitle>
            <DialogDescription>Money in or out that is not a student payment.</DialogDescription>
          </DialogHeader>
          <Field label="Type" htmlFor="kind" required>
            <Select
              items={kindItems}
              value={kind}
              onValueChange={(v) => {
                if (v === "income" || v === "expense") {
                  setKind(v);
                  setCategoryId("");
                }
              }}
            >
              <SelectTrigger id="kind" className="w-full" aria-required>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {kindItems.map((k) => (
                  <SelectItem key={k.value} value={k.value}>
                    {k.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Category" htmlFor="category" required error={errors.category}>
            <Select items={choices} value={categoryId} onValueChange={(v) => v !== null && setCategoryId(v)}>
              <SelectTrigger id="category" className="w-full" aria-required>
                <SelectValue placeholder="Choose a category" />
              </SelectTrigger>
              <SelectContent>
                {choices.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Amount (Rs)" htmlFor="amount" required error={errors.amount}>
            <Input {...controlProps("amount", errors.amount, true)} inputMode="numeric" className={MONEY_INPUT} value={amount} onChange={(e) => setAmount(e.target.value)} />
          </Field>
          <Field label="Date" htmlFor="entry-date" required>
            <Input id="entry-date" type="date" aria-required max={today} value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Note" htmlFor="entry-note" optional>
            <Textarea id="entry-note" rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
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
              Add entry
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function VoidEntry({ entryId, label }: { entryId: string; label: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (reason.trim().length < 3) return setError("Give a reason.");
    start(async () => {
      const result = await voidEntry({ entryId, reason });
      if (result.ok) {
        setOpen(false);
        toast.success("Entry cancelled.");
      }
      else setError(result.error);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="ghost" size="sm" />}>
        Cancel<span className="sr-only"> {label}</span>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Cancel entry</DialogTitle>
            <DialogDescription>It stays on the list, crossed out, and no longer counts in the totals.</DialogDescription>
          </DialogHeader>
          <p className="rounded-lg border border-danger-200 bg-danger-50 px-3 py-2.5 text-sm text-danger-700 dark:text-danger-300">
            Cancelling an entry changes this month&apos;s totals. Give a clear reason.
          </p>
          <Field label="Reason" htmlFor="void-entry-reason" required error={error ?? undefined}>
            <Textarea {...controlProps("void-entry-reason", error ?? undefined, true)} rows={2} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Keep entry
            </Button>
            <Button type="submit" variant="destructive" pending={pending}>
              Cancel entry
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
