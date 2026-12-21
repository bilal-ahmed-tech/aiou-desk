"use client";

import { useState, useTransition } from "react";
import { uploadDocument } from "@/app/(app)/admissions/[id]/document-actions";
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
            <Button type="submit" disabled={pending}>
              {pending ? "Uploading…" : "Upload"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
