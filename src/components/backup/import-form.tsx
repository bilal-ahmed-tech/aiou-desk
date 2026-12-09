"use client";

import { useState, useTransition } from "react";
import { importStudents, type ImportSummary } from "@/app/(app)/backup/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ImportForm() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<ImportSummary | null>(null);

  function submit(formData: FormData) {
    setError(null);
    setSummary(null);
    start(async () => {
      const result = await importStudents(formData);
      if (result.ok) setSummary(result.data);
      else setError(result.error);
    });
  }

  return (
    <form action={submit} className="space-y-3">
      <div className="space-y-1.5">
        <label htmlFor="import-file" className="text-sm font-medium">
          Students CSV file
        </label>
        <Input id="import-file" name="file" type="file" accept=".csv,text/csv" required />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Importing…" : "Import students"}
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
          {error}
        </p>
      ) : null}
      {summary ? (
        <div role="status" className="space-y-2 text-sm">
          <p>
            Added {summary.added}. Skipped {summary.alreadyThere} that already exist (same CNIC).
            {summary.problems.length > 0 ? ` ${summary.problems.length} lines need fixing and were not imported.` : ""}
          </p>
          {summary.problems.length > 0 ? (
            <ul className="list-disc space-y-0.5 pl-5 text-neutral-700">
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
