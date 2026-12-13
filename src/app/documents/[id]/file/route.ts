import { z } from "zod";
import { DOCUMENT_TYPES, cleanFileName } from "@/lib/documents";
import { createClient } from "@/lib/supabase/server";

/**
 * A student document, served from this site so it can be shown inline (preview) or saved
 * (?download=1). Every request checks the sign-in and the staff-only access rule, so a link
 * copied out of the app stops working. The file itself stays in private storage.
 */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!z.uuid().safeParse(id).success) return text("Document not found.", 404);

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return text("Sign in first.", 401);

  const doc = await supabase
    .from("documents")
    .select("storage_path, mime_type, original_name")
    .eq("id", id)
    .maybeSingle();
  if (doc.error) return text("The document could not be loaded.", 500);
  if (doc.data === null) return text("Document not found.", 404);

  const file = await supabase.storage.from("documents").download(doc.data.storage_path);
  if (file.error) return text("The file could not be loaded.", 502);

  const mime = doc.data.mime_type in DOCUMENT_TYPES ? doc.data.mime_type : "application/octet-stream";
  const download = new URL(request.url).searchParams.get("download") === "1";
  const name = cleanFileName(doc.data.original_name ?? "") || "document";
  const ascii = name.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");

  return new Response(file.data.stream(), {
    headers: {
      "Content-Type": mime,
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Content-Length": String(file.data.size),
      "Cache-Control": "private, max-age=60",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function text(message: string, status: number) {
  return new Response(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
