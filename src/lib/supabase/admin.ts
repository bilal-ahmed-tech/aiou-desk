import { createClient } from "@supabase/supabase-js";
import type { Database } from "@db/types/database.types";
import { serviceRoleKey, supabaseEnv } from "@/lib/env";

/**
 * A client that bypasses row security. Only the scheduled backup route may use it, because no
 * one is signed in when the schedule runs. Never import this from a page or an action.
 */
export function createAdminClient() {
  const key = serviceRoleKey();
  if (key === null) return null;
  return createClient<Database>(supabaseEnv().url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
