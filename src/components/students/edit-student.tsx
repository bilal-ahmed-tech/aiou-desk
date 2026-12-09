"use client";

import { useState, useTransition } from "react";
import { updateStudent } from "@/app/(app)/students/[id]/actions";
import { Field } from "@/components/enrolment/field";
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
import { WHATSAPP_MODES } from "@/data/labels";

export interface EditableStudent {
  id: string;
  version: number;
  fullName: string;
  fatherName: string;
  phone: string;
  whatsappMode: "same_as_phone" | "different" | "none";
  whatsappNumber: string;
  email: string;
  address: string;
  notes: string;
}

const MODE_ITEMS = WHATSAPP_MODES.map((m) => ({ value: m.value, label: m.label }));

export function EditStudent({ student }: { student: EditableStudent }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(student);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof EditableStudent>(key: K, value: EditableStudent[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    start(async () => {
      const result = await updateStudent({
        studentId: student.id,
        version: student.version,
        fullName: form.fullName,
        fatherName: form.fatherName,
        phone: form.phone,
        whatsappMode: form.whatsappMode,
        whatsappNumber: form.whatsappNumber,
        email: form.email,
        address: form.address,
        notes: form.notes,
      });
      if (result.ok) setOpen(false);
      else setError(result.error);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setForm(student);
      }}
    >
      <DialogTrigger render={<Button variant="outline" />}>Edit details</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Edit details</DialogTitle>
            <DialogDescription>The CNIC cannot be changed. Contact the owner if it was entered wrongly.</DialogDescription>
          </DialogHeader>
          <Field label="Full name" htmlFor="s-name">
            <Input id="s-name" maxLength={120} value={form.fullName} onChange={(e) => set("fullName", e.target.value)} />
          </Field>
          <Field label="Father's name" htmlFor="s-father">
            <Input id="s-father" maxLength={120} value={form.fatherName} onChange={(e) => set("fatherName", e.target.value)} />
          </Field>
          <Field label="Phone" htmlFor="s-phone">
            <Input id="s-phone" inputMode="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
          </Field>
          <Field label="WhatsApp" htmlFor="s-wa-mode">
            <Select items={MODE_ITEMS} value={form.whatsappMode} onValueChange={(v) => { if (v === "same_as_phone" || v === "different" || v === "none") set("whatsappMode", v); }}>
              <SelectTrigger id="s-wa-mode" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MODE_ITEMS.map((m) => (
                  <SelectItem key={m.value} value={m.value}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          {form.whatsappMode === "different" ? (
            <Field label="WhatsApp number" htmlFor="s-wa">
              <Input id="s-wa" inputMode="tel" value={form.whatsappNumber} onChange={(e) => set("whatsappNumber", e.target.value)} />
            </Field>
          ) : null}
          <Field label="Email" htmlFor="s-email" optional>
            <Input id="s-email" type="email" maxLength={120} value={form.email} onChange={(e) => set("email", e.target.value)} />
          </Field>
          <Field label="Address" htmlFor="s-address" optional>
            <Textarea id="s-address" rows={2} maxLength={300} value={form.address} onChange={(e) => set("address", e.target.value)} />
          </Field>
          <Field label="Notes" htmlFor="s-notes" optional>
            <Textarea id="s-notes" rows={2} maxLength={1000} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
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
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save details"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
