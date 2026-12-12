"use client";

import { useState, useTransition } from "react";
import { getDocumentUrl, uploadDocument } from "@/app/(app)/admissions/[id]/document-actions";
import { Field, controlProps } from "@/components/ui/field";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DOCUMENT_CATEGORIES } from "@/data/labels";
import { MAX_DOCUMENT_BYTES, formatBytes } from "@/lib/documents";
import { resizeImageForUpload } from "@/lib/image-resize";

const ITEMS = DOCUMENT_CATEGORIES.map((c) => ({ value: c.value, label: c.label }));

export function DocumentUpload({ admissionId, studentId }: { admissionId?: string; studentId: string }) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<string>("student_cnic");
  const [otherName, setOtherName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState("");
  const [pending, start] = useTransition();

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) return setError("Choose a file.");
    if (category === "other" && otherName.trim() === "") return setError("Type a short name for this document.");

    setError(null);
    start(async () => {
      // Big phone photos are shrunk before upload; PDFs pass through untouched.
      const prepared = await resizeImageForUpload(file);
      if (prepared.size > MAX_DOCUMENT_BYTES) {
        setError("The file must be 5 MB or smaller.");
        return;
      }
      const data = new FormData();
      if (admissionId) data.set("admissionId", admissionId);
      data.set("studentId", studentId);
      data.set("category", category);
      data.set("otherName", otherName);
      data.set("file", prepared);
      const result = await uploadDocument(data);
      if (result.ok) {
        setOpen(false);
        setOtherName("");
        setFile(null);
        setFileName("");
      } else setError(result.error);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>Upload document</DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>Upload document</DialogTitle>
            <DialogDescription>
              A new file of the same kind replaces the current one. The old file is kept, never deleted.
            </DialogDescription>
          </DialogHeader>
          <Field label="Kind" htmlFor="doc-category" required>
            <Select items={ITEMS} value={category} onValueChange={(v) => v !== null && setCategory(v)}>
              <SelectTrigger id="doc-category" className="w-full" aria-required>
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
            <Field label="Name" htmlFor="doc-other" required>
              <Input {...controlProps("doc-other", undefined, true)} maxLength={60} value={otherName} onChange={(e) => setOtherName(e.target.value)} />
            </Field>
          ) : null}
          <Field label="File" htmlFor="doc-file" required>
            <FileDropzone
              id="doc-file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              maxBytes={MAX_DOCUMENT_BYTES}
              label="Drop the document here, or click to choose"
              hint={`JPG, PNG, WebP or PDF, up to ${formatBytes(MAX_DOCUMENT_BYTES)}.`}
              fileName={fileName}
              busy={pending}
              onSelect={(chosen) => {
                setError(null);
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
