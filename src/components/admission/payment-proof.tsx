"use client";

import { toast } from "@/lib/toast";
import { useState, useTransition } from "react";
import { attachPaymentProof, getPaymentProofUrl } from "@/app/(app)/admissions/[id]/proof-actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FileDropzone } from "@/components/media/file-dropzone";
import { ImageIcon } from "lucide-react";
import { MAX_DOCUMENT_BYTES, formatBytes } from "@/lib/documents";
import { resizeImageForUpload } from "@/lib/image-resize";

export function PaymentProof({
  admissionId,
  paymentId,
  hasProof,
  receiptNo,
}: {
  admissionId: string;
  paymentId: string;
  hasProof: boolean;
  receiptNo: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function open() {
    setError(null);
    start(async () => {
      const result = await getPaymentProofUrl(paymentId);
      if (result.ok) window.open(result.data.url, "_blank", "noopener,noreferrer");
      else setError(result.error);
    });
  }

  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {hasProof ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={open}
          className="gap-1.5"
          aria-label={`View proof for ${receiptNo}`}
          pending={pending}
        >
          <ImageIcon aria-hidden="true" />
          Proof
        </Button>
      ) : null}
      <AttachProof admissionId={admissionId} paymentId={paymentId} receiptNo={receiptNo} hasProof={hasProof} />
      {error ? (
        <span role="alert" className="basis-full text-xs text-danger-700 dark:text-danger-300">
          {error}
        </span>
      ) : null}
    </span>
  );
}

function AttachProof({
  admissionId,
  paymentId,
  receiptNo,
  hasProof,
}: {
  admissionId: string;
  paymentId: string;
  receiptNo: string;
  hasProof: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function chosen(file: File) {
    setError(null);
    setFileName(file.name);
    start(async () => {
      const prepared = await resizeImageForUpload(file);
      if (prepared.size > MAX_DOCUMENT_BYTES) {
        setError("The file must be 5 MB or smaller.");
        setFileName("");
        return;
      }
      const data = new FormData();
      data.set("admissionId", admissionId);
      data.set("paymentId", paymentId);
      data.set("file", prepared);
      const result = await attachPaymentProof(data);
      if (result.ok) {
        setOpen(false);
        toast.success("Payment proof attached.");
        setFileName("");
      } else {
        setError(result.error);
        setFileName("");
      }
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setFileName("");
          setError(null);
        }
      }}
    >
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={`${hasProof ? "Replace" : "Attach"} proof image for ${receiptNo}`}
          />
        }
      >
        {hasProof ? "Replace" : "Attach"}
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{hasProof ? "Replace proof" : "Attach proof"}, {receiptNo}</DialogTitle>
          <DialogDescription>
            A photo or screenshot of the payment proof. It opens only for signed-in staff.
          </DialogDescription>
        </DialogHeader>
        <FileDropzone
          accept="image/jpeg,image/png,image/webp,application/pdf"
          maxBytes={MAX_DOCUMENT_BYTES}
          label="Drop the proof image here, or click to choose"
          hint={`JPG, PNG, WebP or PDF, up to ${formatBytes(MAX_DOCUMENT_BYTES)}.`}
          fileName={fileName}
          busy={pending}
          onSelect={chosen}
          onClear={() => setFileName("")}
        />
        {error ? (
          <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
            {error}
          </p>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
