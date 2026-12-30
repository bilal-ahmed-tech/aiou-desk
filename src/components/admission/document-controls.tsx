"use client";

import { toast } from "@/lib/toast";
import { useState, useTransition } from "react";
import { removeDocument, uploadDocument } from "@/app/(app)/admissions/[id]/document-actions";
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
  // No default: a wrong guess here is how a father's CNIC ends up filed as the student's.
  const [category, setCategory] = useState<string>("");
  const [kindError, setKindError] = useState<string | null>(null);
  const [otherName, setOtherName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState("");
  const [pending, start] = useTransition();

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) return setError("Choose a file.");
    if (category === "") {
      setError(null);
      return setKindError("Choose what this document is.");
    }
    if (category === "other" && otherName.trim() === "") return setError("Type a short name for this document.");

    setError(null);
    setKindError(null);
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
        toast.success("Document uploaded.");
        setOtherName("");
        setCategory("");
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
          <Field label="What is this document?" htmlFor="doc-category" required error={kindError ?? undefined}>
            <Select
              items={ITEMS}
              value={category}
              onValueChange={(v) => {
                if (v === null) return;
                setCategory(v);
                setKindError(null);
              }}
            >
              <SelectTrigger {...controlProps("doc-category", kindError ?? undefined, true)} className="w-full">
                <SelectValue placeholder="Choose what this is" />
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
              Upload
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Takes a document off the lists. The file is kept, nothing is deleted. */
export function RemoveDocument({ documentId, label }: { documentId: string; label: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function confirm() {
    setError(null);
    start(async () => {
      const result = await removeDocument({ documentId });
      if (result.ok) {
        setOpen(false);
        toast.success("Document removed.");
      }
      else setError(result.error);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setError(null);
      }}
    >
      <DialogTrigger render={<Button variant="ghost" size="sm" />}>
        Remove<span className="sr-only"> {label}</span>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove this document?</DialogTitle>
          <DialogDescription>
            {label} will no longer show in the list. The file is kept safely and nothing is deleted. You can upload
            a correct one any time.
          </DialogDescription>
        </DialogHeader>
        {error ? (
          <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
            {error}
          </p>
        ) : null}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Keep it
          </Button>
          <Button type="button" onClick={confirm} pending={pending}>
            Remove
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
