"use client";

import { toast } from "@/lib/toast";
import { useState, useTransition } from "react";
import {
  clearAiouFeePaid,
  confirmAiouFee,
  getAiouProofUrl,
  markAiouFeePaid,
} from "@/app/(app)/admissions/[id]/aiou-fee-actions";
import { Field, MONEY_INPUT } from "@/components/ui/field";
import { FileDropzone } from "@/components/media/file-dropzone";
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
import { formatDate } from "@/lib/format";
import { resizeImageForUpload } from "@/lib/image-resize";
import { parseMoney } from "@/lib/enrolment";
import { MAX_DOCUMENT_BYTES, formatBytes } from "@/lib/documents";

export function ConfirmAiouFee({
  admissionId,
  feeItemId,
  label,
  fee,
  confirmed,
  paidOn,
  challanNo,
  hasProof,
  today,
}: {
  admissionId: string;
  feeItemId: string;
  label: string;
  fee: number | null;
  confirmed: boolean;
  /** "2026-12-09" or null when the AIOU fee is not marked paid. */
  paidOn: string | null;
  challanNo: string | null;
  hasProof: boolean;
  today: string;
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
    <li className="space-y-1.5 py-3 text-sm first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="min-w-0">
          <p className="font-medium text-foreground">{label}</p>
          <p className="text-xs text-muted-foreground">
            {fee === null ? "Not entered" : confirmed && !changed ? "Confirmed" : "Not confirmed yet"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Input
            aria-label={`AIOU fee, ${label}`}
            aria-required
            inputMode="numeric"
            className={`${MONEY_INPUT} w-28`}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <Button variant="outline" disabled={(confirmed && !changed)} onClick={save} pending={pending}>
            {changed ? "Save and confirm" : "Confirm"}
          </Button>
        </div>
      </div>
      <AiouPaidControl
        admissionId={admissionId}
        feeItemId={feeItemId}
        label={label}
        paidOn={paidOn}
        challanNo={challanNo}
        hasProof={hasProof}
        today={today}
      />
      {error ? (
        <p role="alert" className="text-xs text-danger-700 dark:text-danger-300">
          {error}
        </p>
      ) : null}
    </li>
  );
}

/** "Mark AIOU fee paid": date, challan number and an optional challan screenshot. */
function AiouPaidControl({
  admissionId,
  feeItemId,
  label,
  paidOn,
  challanNo,
  hasProof,
  today,
}: {
  admissionId: string;
  feeItemId: string;
  label: string;
  paidOn: string | null;
  challanNo: string | null;
  hasProof: boolean;
  today: string;
}) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(today);
  const [challan, setChallan] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function viewProof() {
    setError(null);
    start(async () => {
      const result = await getAiouProofUrl(feeItemId);
      if (result.ok) window.open(result.data.url, "_blank", "noopener,noreferrer");
      else setError(result.error);
    });
  }

  function clear() {
    setError(null);
    start(async () => {
      const result = await clearAiouFeePaid({ admissionId, feeItemId });
      if (!result.ok) setError(result.error);
    });
  }

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today) {
      setError("Choose today or an earlier date.");
      return;
    }
    setError(null);
    start(async () => {
      const data = new FormData();
      data.set("admissionId", admissionId);
      data.set("feeItemId", feeItemId);
      data.set("paidOn", date);
      data.set("challanNo", challan);
      if (file !== null) {
        const prepared = await resizeImageForUpload(file);
        if (prepared.size > MAX_DOCUMENT_BYTES) {
          setError("The file must be 5 MB or smaller.");
          return;
        }
        data.set("file", prepared);
      }
      const result = await markAiouFeePaid(data);
      if (result.ok) {
        setOpen(false);
        toast.success("AIOU fee marked as paid.");
        setChallan("");
        setFile(null);
        setFileName("");
      } else setError(result.error);
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border pt-2">
      <p className="text-xs text-muted-foreground">
        {paidOn === null ? (
          "AIOU fee not marked paid"
        ) : (
          <>
            Paid to AIOU {formatDate(paidOn)}
            {challanNo ? `, challan ${challanNo}` : ""}
            {hasProof ? ", proof attached" : ""}
          </>
        )}
      </p>
      <span className="flex items-center gap-1">
        {hasProof ? (
          <Button type="button" variant="ghost" size="sm" onClick={viewProof} disabled={pending}>
            View challan
          </Button>
        ) : null}
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button variant="ghost" size="sm" />}>
            {paidOn === null ? "Mark AIOU fee paid" : "Update"}
          </DialogTrigger>
          <DialogContent className="max-h-[85dvh] overflow-y-auto">
            <form onSubmit={submit} noValidate className="space-y-4">
              <DialogHeader>
                <DialogTitle>Mark AIOU fee paid, {label}</DialogTitle>
                <DialogDescription>
                  The date the AIOU challan was paid, its number if you have it, and the challan screenshot.
                </DialogDescription>
              </DialogHeader>
              <Field label="Paid on" htmlFor="aiou-paid-on" required>
                <Input
                  id="aiou-paid-on"
                  type="date"
                  aria-required
                  max={today}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </Field>
              <Field label="Challan number" htmlFor="aiou-challan" optional>
                <Input
                  id="aiou-challan"
                  maxLength={80}
                  value={challan}
                  onChange={(e) => setChallan(e.target.value)}
                />
              </Field>
              <Field label="Challan screenshot" htmlFor="aiou-proof" optional>
                <FileDropzone
                  id="aiou-proof"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  maxBytes={MAX_DOCUMENT_BYTES}
                  label="Drop the challan here, or click to choose"
                  hint={`JPG, PNG, WebP or PDF, up to ${formatBytes(MAX_DOCUMENT_BYTES)}.`}
                  fileName={fileName}
                  busy={pending}
                  onSelect={(chosen) => {
                    setFile(chosen);
                    setFileName(chosen.name);
                  }}
                  onClear={() => {
                    setFile(null);
                    setFileName("");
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
                <Button type="submit" pending={pending}>
                  Save
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        {paidOn !== null ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={clear}
            className="text-danger-700 hover:text-danger-700 dark:text-danger-300 dark:hover:text-danger-300"
            pending={pending}
          >
            Clear
          </Button>
        ) : null}
      </span>
      {error !== null && !open ? (
        <p role="alert" className="basis-full text-xs text-danger-700 dark:text-danger-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}
