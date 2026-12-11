"use client";

import { useState, useTransition } from "react";
import { CheckCircle2 } from "lucide-react";
import { importStudents, type ImportSummary } from "@/app/(app)/backup/actions";
import { FileDropzone } from "@/components/media/file-dropzone";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";

const MAX_FILE_BYTES = 1_000_000;

export function ImportForm() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState("");

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setError("Choose a CSV file.");
      return;
    }
    setError(null);
    setSummary(null);
    const data = new FormData();
    data.set("file", file);
    start(async () => {
      const result = await importStudents(data);
      if (result.ok) {
        setSummary(result.data);
        setFile(null);
        setFileName("");
      } else setError(result.error);
    });
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <Field label="CSV file" htmlFor="import-file" required>
        <FileDropzone
          id="import-file"
          accept=".csv,text/csv"
          maxBytes={MAX_FILE_BYTES}
          label="Drop the CSV file here, or click to choose"
          hint="First line: full_name, father_name, cnic, phone. Up to 1 MB."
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
      <Button type="submit" disabled={pending || file === null}>
        {pending ? "Importing…" : "Import students"}
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
          {error}
        </p>
      ) : null}
      {summary ? (
        <div role="status" className="space-y-2 rounded-lg border border-border bg-card p-3 text-sm">
          <p className="flex items-start gap-2">
            <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success-700 dark:text-success-300" />
            <span>
              Added {summary.added}. Skipped {summary.alreadyThere} that already exist (same CNIC).
              {summary.problems.length > 0 ? ` ${summary.problems.length} lines need fixing and were not imported.` : ""}
            </span>
          </p>
          {summary.problems.length > 0 ? (
            <ul className="list-disc space-y-0.5 pl-9 text-neutral-700 dark:text-neutral-300">
              {summary.problems.slice(0, 20).map((p) => (
                <li key={`${p.line}-${p.message}`}>
                  Line {p.line}: {p.message}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}
