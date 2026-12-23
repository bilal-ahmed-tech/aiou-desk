import { createClient } from "@supabase/supabase-js";
import type { Database } from "@db/types/database.types";
import { serviceRoleKey, supabaseEnv } from "@/lib/env";

/**
 * A service-role client used ONLY for Supabase Auth admin calls, such as creating a team
 * member's login from the Team page. It bypasses row security, so it must never be imported
 * by a page; every server action that uses it first checks the signed-in owner. The key stays
 * on the server and never reaches the browser.
 */
export function createAuthAdminClient() {
  const key = serviceRoleKey();
  if (key === null) return null;
  return createClient<Database>(supabaseEnv().url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
