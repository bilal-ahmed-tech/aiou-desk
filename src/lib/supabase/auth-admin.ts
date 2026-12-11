import { createClient } from "@supabase/supabase-js";
import type { Database } from "@db/types/database.types";

/**
 * A service-role client used ONLY for Supabase Auth admin calls, such as creating a team
 * member's login from the Team page. It bypasses row security, so it must never be imported
 * by a page; every server action that uses it first checks the signed-in owner. The key stays
 * on the server and never reaches the browser.
 */
export function createAuthAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return null;
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
