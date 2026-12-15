"use client";

/**
 * Old versions of the app kept enrolment drafts, passwords included, in this browser as plain text.
 * Drafts now live on the server and never hold passwords, so anything left behind is removed:
 * when the sign-in page opens, when the enrolment form opens, and at sign-out.
 */
export function purgeLegacyDrafts(): void {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith("enrolment-draft") || key.endsWith("-draft")) localStorage.removeItem(key);
    }
  } catch {
    // Storage can be blocked. There is nothing to remove then.
  }
}

/** Kept under its old name for the sign-out button. */
export const clearAllDrafts = purgeLegacyDrafts;
