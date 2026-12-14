"use client";

import { useState, useTransition } from "react";
import { LoaderCircle } from "lucide-react";
import { updateStudent } from "@/app/(app)/students/[id]/actions";
import { Field, controlProps } from "@/components/ui/field";
import { LocationFields } from "@/components/enrolment/location-fields";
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
import { limitCnic, limitPhone } from "@/lib/identity";

export interface EditableStudent {
  id: string;
  /** Shown and sent only when the signed-in person is the owner. */
  cnic: string;
  version: number;
  fullName: string;
  fatherName: string;
  phone: string;
  whatsappMode: "same_as_phone" | "different" | "none";
  whatsappNumber: string;
  email: string;
  provinceCode: string;
  districtCode: string;
  tehsil: string;
  address: string;
  notes: string;
  referralName: string;
  referralPhone: string;
}

const MODE_ITEMS = WHATSAPP_MODES.map((m) => ({ value: m.value, label: m.label }));

export function EditStudent({ student, canEditCnic }: { student: EditableStudent; canEditCnic: boolean }) {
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
        ...(canEditCnic ? { cnic: form.cnic } : {}),
        version: student.version,
        fullName: form.fullName,
        fatherName: form.fatherName,
        phone: form.phone,
        whatsappMode: form.whatsappMode,
        whatsappNumber: form.whatsappNumber,
        email: form.email,
        provinceCode: form.provinceCode,
        districtCode: form.districtCode,
        tehsil: form.tehsil,
        address: form.address,
        notes: form.notes,
        referralName: form.referralName,
        referralPhone: form.referralPhone,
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
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <form onSubmit={submit} noValidate className="space-y-5">
          <DialogHeader>
            <DialogTitle>Edit details</DialogTitle>
            <DialogDescription>
              {canEditCnic
                ? "As the owner you can correct the CNIC. The change is saved in the change history."
                : "The CNIC can only be changed by the owner. Ask the owner if it was entered wrongly."}
            </DialogDescription>
          </DialogHeader>

          <fieldset className="space-y-4">
            <legend className="mb-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Names
            </legend>
            {canEditCnic ? (
              <Field label="CNIC or B-Form" htmlFor="s-cnic" hint="13 digits. Dashes are added for you." required>
                <Input
                  id="s-cnic"
                  inputMode="numeric"
                  maxLength={15}
                  autoComplete="off"
                  className="font-mono tabular-nums"
                  value={form.cnic}
                  onChange={(e) => set("cnic", limitCnic(e.target.value))}
                />
              </Field>
            ) : null}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" htmlFor="s-name" required>
                <Input id="s-name" maxLength={120} value={form.fullName} onChange={(e) => set("fullName", e.target.value)} />
              </Field>
              <Field label="Father's name" htmlFor="s-father" required>
                <Input id="s-father" maxLength={120} value={form.fatherName} onChange={(e) => set("fatherName", e.target.value)} />
              </Field>
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="mb-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Contact
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Phone" htmlFor="s-phone" required>
                <Input id="s-phone" inputMode="tel" maxLength={16} className="font-mono tabular-nums" value={form.phone} onChange={(e) => set("phone", limitPhone(e.target.value))} />
              </Field>
              <Field label="WhatsApp" htmlFor="s-wa-mode" required>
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
            </div>
            {form.whatsappMode === "different" ? (
              <Field label="WhatsApp number" htmlFor="s-wa" required>
                <Input id="s-wa" inputMode="tel" maxLength={16} className="font-mono tabular-nums" value={form.whatsappNumber} onChange={(e) => set("whatsappNumber", limitPhone(e.target.value))} />
              </Field>
            ) : null}
            <Field label="Email" htmlFor="s-email" optional>
              <Input id="s-email" type="email" maxLength={120} value={form.email} onChange={(e) => set("email", e.target.value)} />
            </Field>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="mb-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Location
            </legend>
            <LocationFields
              idPrefix="s-"
              value={{
                provinceCode: form.provinceCode,
                districtCode: form.districtCode,
                tehsil: form.tehsil,
              }}
              errors={{}}
              onChange={(patch) =>
                setForm((current) => ({
                  ...current,
                  provinceCode: patch.provinceCode ?? current.provinceCode,
                  districtCode: patch.districtCode ?? current.districtCode,
                  tehsil: patch.tehsil ?? current.tehsil,
                }))
              }
            />
            <Field label="Address" htmlFor="s-address" required>
              <Textarea
                {...controlProps("s-address", undefined, true)}
                rows={2}
                maxLength={300}
                value={form.address}
                onChange={(e) => set("address", e.target.value)}
              />
            </Field>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="mb-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Referral and notes
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Referred by" htmlFor="s-referral-name" optional>
                <Input id="s-referral-name" maxLength={120} value={form.referralName} onChange={(e) => set("referralName", e.target.value)} />
              </Field>
              <Field label="Referral phone" htmlFor="s-referral-phone" optional>
                <Input id="s-referral-phone" type="tel" maxLength={16} className="font-mono tabular-nums" value={form.referralPhone} onChange={(e) => set("referralPhone", limitPhone(e.target.value))} />
              </Field>
            </div>
            <Field label="Notes" htmlFor="s-notes" optional>
              <Textarea id="s-notes" rows={2} maxLength={1000} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
            </Field>
          </fieldset>

          {error ? (
            <p
              role="alert"
              className="rounded-lg border border-danger-200 bg-danger-50 px-3 py-2 text-sm text-danger-700 dark:text-danger-300"
            >
              {error}
            </p>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={pending} onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? (
                <>
                  <LoaderCircle className="motion-safe:animate-spin" aria-hidden="true" />
                  Saving…
                </>
              ) : (
                "Save details"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
