import { createClient } from "@supabase/supabase-js";
import type { Database } from "@db/types/database.types";

/**
 * A client that bypasses row security. Only the scheduled backup route may use it, because no
 * one is signed in when the schedule runs. Never import this from a page or an action.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return null;
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
