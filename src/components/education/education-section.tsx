"use client";

import { toast } from "@/lib/toast";
import { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { removeEducation, saveEducation } from "@/app/(app)/students/[id]/education-actions";
import { DocumentActions } from "@/components/documents/document-viewer";
import { EducationFieldset } from "@/components/education/education-fieldset";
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
import { Field } from "@/components/ui/field";
import {
  checkEducation,
  emptyEducationFields,
  educationSummary,
  marksText,
  type EducationErrors,
  type EducationFields,
} from "@/lib/education";

export interface EducationItem extends EducationFields {
  id: string;
  /** The certificate document, or null when none is on file. */
  documentId: string | null;
  /** File type of the certificate, for the preview. Null when none is on file. */
  documentMime: string | null;
}

const FILE_ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";

/** Add or change one degree. Opens from a button; `item` is set when changing. */
function EducationDialog({
  studentId,
  item,
  children,
}: {
  studentId: string;
  item?: EducationItem;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [fields, setFields] = useState<EducationFields>(item ?? emptyEducationFields());
  const [certificate, setCertificate] = useState<File | null>(null);
  const [errors, setErrors] = useState<EducationErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const idPrefix = `edu-${item?.id ?? "new"}`;

  function reset(next: boolean) {
    setOpen(next);
    if (next) {
      setFields(item ?? emptyEducationFields());
      setCertificate(null);
      setErrors({});
      setError(null);
    }
  }

  function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const checked = checkEducation(fields, new Date().getFullYear());
    if (!checked.ok) {
      setErrors(checked.errors);
      const first = Object.keys(checked.errors)[0];
      if (first) document.getElementById(`${idPrefix}-${first}`)?.focus();
      return;
    }
    setErrors({});
    setError(null);
    const data = new FormData();
    data.set("studentId", studentId);
    if (item) data.set("educationId", item.id);
    for (const [name, value] of Object.entries(fields)) data.set(name, value);
    if (certificate) data.set("certificate", certificate);
    start(async () => {
      const result = await saveEducation(data);
      if (result.ok) {
        setOpen(false);
        toast.success("Education saved.");
      }
      else setError(result.error);
    });
  }

  return (
    <Dialog open={open} onOpenChange={reset}>
      <DialogTrigger render={<Button variant={item ? "ghost" : "outline"} size="sm" />}>{children}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>{item ? "Change degree" : "Add a degree"}</DialogTitle>
            <DialogDescription>Fill in what is on the certificate. Only the starred boxes are needed.</DialogDescription>
          </DialogHeader>
          <EducationFieldset
            idPrefix={idPrefix}
            value={fields}
            errors={errors}
            onChange={(patch) => setFields((current) => ({ ...current, ...patch }))}
            certificate={
              <Field
                label="Certificate or marksheet"
                htmlFor={`${idPrefix}-certificate`}
                optional
                hint={item?.documentId ? "A certificate is on file. Choose a file to replace it." : undefined}
              >
                <FileDropzone
                  id={`${idPrefix}-certificate`}
                  accept={FILE_ACCEPT}
                  label="Drop the certificate here"
                  hint="Click, drop a file, or paste it. JPG, PNG, WebP or PDF, up to 5 MB"
                  fileName={certificate?.name ?? null}
                  onSelect={setCertificate}
                  onClear={() => setCertificate(null)}
                />
              </Field>
            }
          />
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
              Save degree
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RemoveEducation({ studentId, educationId, label }: { studentId: string; educationId: string; label: string }) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!asking) {
    return (
      <Button variant="ghost" size="sm" onClick={() => setAsking(true)}>
        Remove<span className="sr-only"> {label}</span>
      </Button>
    );
  }
  return (
    <div role="alert" className="flex flex-wrap items-center gap-2 text-xs">
      <span>Remove this degree? Its certificate stays in Documents.</span>
      <Button
        variant="destructive"
        size="sm"
        onClick={() =>
          start(async () => {
            const result = await removeEducation({ studentId, educationId });
            if (!result.ok) setError(result.error);
          })
        }
        pending={pending}
      >
        Yes, remove it
      </Button>
      <Button variant="ghost" size="sm" onClick={() => setAsking(false)}>
        Keep it
      </Button>
      {error ? <span className="text-danger-700 dark:text-danger-300">{error}</span> : null}
    </div>
  );
}

/** The Education tab of a student: every degree, with its certificate, and buttons to add or change. */
export function EducationSection({ studentId, items }: { studentId: string; items: EducationItem[] }) {
  return (
    <section aria-labelledby="education-heading" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="education-heading" className="sr-only">
          Education
        </h2>
        <p className="text-sm text-muted-foreground">
          The degrees this student has already passed, as on the admission form.
        </p>
        <EducationDialog studentId={studentId}>
          <Plus aria-hidden="true" />
          Add a degree
        </EducationDialog>
      </div>

      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
          No degrees added yet.
        </p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {items.map((item) => {
            const marks = marksText(
              item.obtainedMarks === "" ? null : Number(item.obtainedMarks),
              item.totalMarks === "" ? null : Number(item.totalMarks),
            );
            const summary = educationSummary({
              level: item.level === "" ? "other" : item.level,
              degree_name: item.degreeName === "" ? null : item.degreeName,
              institute: item.institute,
              passing_year: Number(item.passingYear),
            });
            return (
              <li key={item.id} className="space-y-2 px-4 py-3 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">{summary}</p>
                    <p className="text-xs text-muted-foreground">
                      {[item.rollNo ? `Roll no ${item.rollNo}` : null, marks, item.grade || null]
                        .filter((part): part is string => part !== null)
                        .join(", ") || "No marks entered"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {item.documentId && item.documentMime ? (
                      <DocumentActions
                        documentId={item.documentId}
                        mime={item.documentMime}
                        label={`certificate, ${summary}`}
                      />
                    ) : (
                      <span className="px-2 text-xs text-muted-foreground">No certificate</span>
                    )}
                    <EducationDialog studentId={studentId} item={item}>
                      Change<span className="sr-only"> {summary}</span>
                    </EducationDialog>
                  </div>
                </div>
                <RemoveEducation studentId={studentId} educationId={item.id} label={summary} />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
