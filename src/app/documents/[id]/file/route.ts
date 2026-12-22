import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { DOCUMENT_TYPES, contentDisposition } from "@/lib/documents";
import { limitResponse } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

/**
 * A student document, served from this site so it can be shown inline (preview) or saved
 * (?download=1). Every request checks the sign-in and the staff-only access rule, so a link
 * copied out of the app stops working. The file itself stays in private storage.
 */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!z.uuid().safeParse(id).success) return text("Document not found.", 404);

  let user;
  try {
    user = await getCurrentUser();
  } catch {
    return text("Your access could not be checked.", 500);
  }
  if (!user) return text("Sign in first.", 401);
  // The same rule as every page: an active member of staff with a role.
  if (user.role === null || !user.isActive) return text("You do not have access.", 403);
  const limited = await limitResponse("fileView", user.id);
  if (limited) return limited;

  const supabase = await createClient();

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

  return new Response(file.data.stream(), {
    headers: {
      "Content-Type": mime,
      "Content-Disposition": contentDisposition(doc.data.original_name, download),
      "Content-Length": String(file.data.size),
      "Cache-Control": "private, max-age=60",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function text(message: string, status: number) {
  return new Response(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
