import { DocumentUpload, OpenDocument } from "@/components/admission/document-controls";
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
    <section aria-labelledby="documents-heading" className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id="documents-heading" className="text-sm font-semibold">
          Documents
        </h2>
        <DocumentUpload admissionId={admissionId} studentId={studentId} />
      </div>
      {error ? null : (
        <ul aria-label="Which documents are on file" className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {DOCUMENT_CATEGORIES.filter((c) => c.value !== "other").map((c) => {
            const have = data.some((d) => d.category === c.value);
            return (
              <li key={c.value} className={have ? "text-neutral-900" : "text-neutral-600"}>
                <span aria-hidden="true">{have ? "✓" : "✗"}</span> {c.label}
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
        <p className="rounded-lg border border-neutral-200 bg-card px-4 py-4 text-sm text-neutral-600">
          No documents yet. JPG, PNG, WebP or PDF, up to 5 MB.
        </p>
      ) : (
        <ul className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-card">
          {data.map((doc) => {
            const label =
              doc.category === "other"
                ? (doc.other_name ?? "Other")
                : (DOCUMENT_CATEGORIES.find((c) => c.value === doc.category)?.label ?? doc.category);
            return (
              <li key={doc.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">{label}</p>
                  <p className="truncate text-xs text-neutral-600">
                    {doc.original_name ?? "File"}, {formatBytes(doc.size_bytes)}, added {formatDate(doc.created_at)}
                  </p>
                </div>
                <OpenDocument documentId={doc.id} label={label} />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
