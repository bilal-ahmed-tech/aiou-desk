"use client";

import { useRef, useState, useTransition } from "react";
import { attachPaymentProof, getPaymentProofUrl } from "@/app/(app)/admissions/[id]/proof-actions";
import { Button } from "@/components/ui/button";
import { MAX_DOCUMENT_BYTES } from "@/lib/documents";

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
  const fileRef = useRef<HTMLInputElement>(null);

  function open() {
    setError(null);
    start(async () => {
      const result = await getPaymentProofUrl(paymentId);
      if (result.ok) window.open(result.data.url, "_blank", "noopener,noreferrer");
      else setError(result.error);
    });
  }

  function chosen() {
    const file = fileRef.current?.files?.[0];
    if (!file) return;
    if (file.size > MAX_DOCUMENT_BYTES) return setError("The file must be 5 MB or smaller.");
    const data = new FormData();
    data.set("admissionId", admissionId);
    data.set("paymentId", paymentId);
    data.set("file", file);
    setError(null);
    start(async () => {
      const result = await attachPaymentProof(data);
      if (!result.ok) setError(result.error);
      if (fileRef.current) fileRef.current.value = "";
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {hasProof ? (
        <Button type="button" variant="ghost" size="sm" onClick={open} disabled={pending} aria-label={`View proof for ${receiptNo}`}>
          View proof
        </Button>
      ) : null}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => fileRef.current?.click()}
        disabled={pending}
        aria-label={`${hasProof ? "Replace" : "Attach"} proof image for ${receiptNo}`}
      >
        {hasProof ? "Replace" : "Attach image"}
      </Button>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" capture="environment" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={chosen} />
      {error ? <span role="alert" className="text-xs text-danger-700 dark:text-danger-300">{error}</span> : null}
    </div>
  );
}
