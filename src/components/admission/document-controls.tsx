"use client";

import { useRef, useState, useTransition } from "react";
import { getDocumentUrl, uploadDocument } from "@/app/(app)/admissions/[id]/document-actions";
import { Field, controlProps } from "@/components/enrolment/field";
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
import { DOCUMENT_CATEGORIES } from "@/data/labels";
import { MAX_DOCUMENT_BYTES } from "@/lib/documents";

const ITEMS = DOCUMENT_CATEGORIES.map((c) => ({ value: c.value, label: c.label }));

export function DocumentUpload({ admissionId, studentId }: { admissionId: string; studentId: string }) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<string>("student_cnic");
  const [otherName, setOtherName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) return setError("Choose a file.");
    if (file.size > MAX_DOCUMENT_BYTES) return setError("The file must be 5 MB or smaller.");
    if (category === "other" && otherName.trim() === "") return setError("Type a short name for this document.");

    const data = new FormData();
    data.set("admissionId", admissionId);
    data.set("studentId", studentId);
    data.set("category", category);
    data.set("otherName", otherName);
    data.set("file", file);
    setError(null);
    start(async () => {
      const result = await uploadDocument(data);
      if (result.ok) {
        setOpen(false);
        setOtherName("");
      } else setError(result.error);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>Upload document</DialogTrigger>
      <DialogContent>
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Upload document</DialogTitle>
            <DialogDescription>
              A new file of the same kind replaces the current one. The old file is kept, never deleted.
            </DialogDescription>
          </DialogHeader>
          <Field label="Kind" htmlFor="doc-category">
            <Select items={ITEMS} value={category} onValueChange={(v) => v !== null && setCategory(v)}>
              <SelectTrigger id="doc-category" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ITEMS.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          {category === "other" ? (
            <Field label="Name" htmlFor="doc-other">
              <Input {...controlProps("doc-other", undefined)} maxLength={60} value={otherName} onChange={(e) => setOtherName(e.target.value)} />
            </Field>
          ) : null}
          <Field label="File" htmlFor="doc-file" hint="JPG, PNG, WebP or PDF, up to 5 MB.">
            <Input id="doc-file" ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" />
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
              {pending ? "Uploading…" : "Upload"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function OpenDocument({ documentId, label }: { documentId: string; label: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function open() {
    setError(null);
    start(async () => {
      const result = await getDocumentUrl(documentId);
      if (result.ok) window.open(result.data.url, "_blank", "noopener,noreferrer");
      else setError(result.error);
    });
  }

  return (
    <div className="flex shrink-0 flex-col items-end">
      <Button variant="ghost" size="sm" disabled={pending} onClick={open}>
        {pending ? "Opening…" : "Open"}
        <span className="sr-only"> {label}</span>
      </Button>
      {error ? (
        <p role="alert" className="text-xs text-danger-700 dark:text-danger-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}
