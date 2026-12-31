"use client";

import { logout } from "./actions";
import { purgeLegacyDrafts } from "@/lib/clear-drafts";

/** Client-side logout that clears form drafts before signing out */
export async function handleLogout() {
  purgeLegacyDrafts();
  await logout();
}
