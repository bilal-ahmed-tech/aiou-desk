"use client";

/** Clear all form drafts from localStorage (call on logout) */
export function clearAllDrafts() {
  const keys = Object.keys(localStorage);
  keys.forEach((key) => {
    if (key.startsWith("enrolment-draft") || key.endsWith("-draft")) {
      localStorage.removeItem(key);
    }
  });
}
