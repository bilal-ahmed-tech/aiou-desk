import { updateSession } from "@/lib/supabase/proxy";

export async function GET(request: Request) {
  return updateSession(request);
}
