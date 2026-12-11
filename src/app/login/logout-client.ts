"use client";

import { logout } from "./actions";
import { clearAllDrafts } from "@/lib/clear-drafts";

/** Client-side logout that clears form drafts before signing out */
export async function handleLogout() {
  clearAllDrafts();
  await logout();
}
