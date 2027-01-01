"use client";

import { Plus, Trash2 } from "lucide-react";
import { EducationFieldset } from "@/components/education/education-fieldset";
import { FileDropzone } from "@/components/media/file-dropzone";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { emptyEducation, type EducationDraft, type EducationErrors, type EducationFields } from "@/lib/education";
import { SectionHeading } from "@/components/section-heading";

const FILE_ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";
const FIELD_NAMES: readonly (keyof EducationFields)[] = [
  "level",
  "degreeName",
  "institute",
  "rollNo",
  "passingYear",
  "obtainedMarks",
  "totalMarks",
  "grade",
];

/** Picks this entry's messages out of the form's flat error list. */
function errorsFor(index: number, errors: Record<string, string>): EducationErrors {
  const found: EducationErrors = {};
  for (const name of FIELD_NAMES) {
    const message = errors[`education.${index}.${name}`];
    if (message !== undefined) found[name] = message;
  }
  return found;
}

/**
 * The "Previous education" part of the enrolment form. Each degree is its own box, and
 * "Add another degree" adds one more, like the lines on the paper admission form.
 */
export function EducationEditor({
  entries,
  errors,
  onChange,
}: {
  entries: EducationDraft[];
  errors: Record<string, string>;
  onChange: (next: EducationDraft[]) => void;
}) {
  function patch(index: number, change: Partial<EducationDraft>) {
    onChange(entries.map((entry, i) => (i === index ? { ...entry, ...change } : entry)));
  }

  return (
    <section aria-labelledby="education-heading" className="space-y-4 border-t border-border pt-5">
      <div className="space-y-1">
        <SectionHeading as="h3" size="sub" id="education-heading">
          Previous education <span className="font-normal text-muted-foreground">(optional)</span>
        </SectionHeading>
        <p className="text-sm text-muted-foreground">
          Add each degree the student has passed, with the certificate if you have it. You can add or change
          these later on the student page.
        </p>
      </div>

      {entries.map((entry, index) => (
        <div key={entry.key} className="space-y-4 rounded-lg border border-border p-4">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-medium">Degree {index + 1}</h4>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onChange(entries.filter((_, i) => i !== index))}
            >
              <Trash2 aria-hidden="true" />
              Remove<span className="sr-only"> degree {index + 1}</span>
            </Button>
          </div>
          <EducationFieldset
            idPrefix={`education-${entry.key}`}
            value={entry}
            errors={errorsFor(index, errors)}
            onChange={(change) => patch(index, change)}
            certificate={
              <Field
                label="Certificate or marksheet"
                htmlFor={`education-${entry.key}-certificate`}
                optional
              >
                <FileDropzone
                  id={`education-${entry.key}-certificate`}
                  accept={FILE_ACCEPT}
                  label="Drop the certificate here"
                  hint="Click, drop a file, or paste it. JPG, PNG, WebP or PDF, up to 5 MB"
                  fileName={entry.certificate?.name ?? null}
                  onSelect={(file) => patch(index, { certificate: file })}
                  onClear={() => patch(index, { certificate: null })}
                />
              </Field>
            }
          />
        </div>
      ))}

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onChange([...entries, emptyEducation(crypto.randomUUID())])}
      >
        <Plus aria-hidden="true" />
        {entries.length === 0 ? "Add a degree" : "Add another degree"}
      </Button>
    </section>
  );
}
