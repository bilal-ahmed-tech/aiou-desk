import { Check, FileText, X } from "lucide-react";
import { DocumentUpload, RemoveDocument } from "@/components/admission/document-controls";
import { DocumentActions, DocumentThumb } from "@/components/documents/document-viewer";
import { SectionShell } from "@/components/admission/section-shell";
import { DOCUMENT_CATEGORIES } from "@/data/labels";
import { formatBytes } from "@/lib/documents";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

/** The student's documents. Files stay in private storage and open through a short-lived link. */
export async function DocumentsSection({
  admissionId,
  studentId,
}: {
  admissionId: string;
  studentId: string;
}) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("documents")
    .select("id, category, other_name, original_name, mime_type, size_bytes, created_at, replaced_at")
    .eq("student_id", studentId)
    .is("replaced_at", null)
    .order("created_at", { ascending: false });

  return (
    <SectionShell
      id="documents-heading"
      title="Documents"
      actions={error || data.length > 0 ? <DocumentUpload admissionId={admissionId} studentId={studentId} /> : undefined}
    >
      {error ? null : (
        <ul
          aria-label="Which documents are on file"
          className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs"
        >
          {DOCUMENT_CATEGORIES.filter((c) => c.value !== "other").map((c) => {
            // A degree's certificate added under Previous education is saved as "Other: Certificate: ...",
            // so it counts here too. Otherwise the list says a certificate is missing when it is on file.
            const have = data.some(
              (d) =>
                d.category === c.value ||
                (c.value === "certificate" && d.category === "other" && (d.other_name ?? "").startsWith("Certificate: ")),
            );
            return (
              <li
                key={c.value}
                className={`inline-flex items-center gap-1.5 ${have ? "text-foreground" : "text-muted-foreground"}`}
              >
                {have ? (
                  <Check aria-hidden="true" className="size-3.5 text-success-700 dark:text-success-300" />
                ) : (
                  <X aria-hidden="true" className="size-3.5" />
                )}
                {c.label}
                <span className="sr-only">{have ? ", on file" : ", missing"}</span>
              </li>
            );
          })}
        </ul>
      )}
      {error ? (
        <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
          The documents could not be loaded.
        </p>
      ) : data.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-border px-4 py-4">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <FileText aria-hidden="true" className="size-4" />
            No documents yet. JPG, PNG, WebP or PDF, up to 5 MB.
          </p>
          <DocumentUpload admissionId={admissionId} studentId={studentId} />
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {data.map((doc) => {
            const label =
              doc.category === "other"
                ? (doc.other_name ?? "Other")
                : (DOCUMENT_CATEGORIES.find((c) => c.value === doc.category)?.label ?? doc.category);
            return (
              <li
                key={doc.id}
                className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5 text-sm first:pt-0 last:pb-0"
              >
                <DocumentThumb documentId={doc.id} mime={doc.mime_type} label={label} />
                <div className="min-w-0 flex-1 basis-40">
                  <p className="font-medium text-foreground">{label}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {doc.original_name ?? "File"}, {formatBytes(doc.size_bytes)}, added{" "}
                    {formatDate(doc.created_at)}
                  </p>
                </div>
                <div className="ml-auto flex flex-wrap items-center">
                  <DocumentActions documentId={doc.id} mime={doc.mime_type} label={label} />
                  <RemoveDocument documentId={doc.id} label={label} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </SectionShell>
  );
}
