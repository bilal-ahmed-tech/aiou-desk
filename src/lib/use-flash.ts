"use client";

import { useEffect, useState } from "react";

export type Flash = { ok: boolean; text: string };

/**
 * The one-line result of a save. It is hidden while the save is still running, so a "Saved." never shows before
 * the button stops spinning, and a success message goes away by itself after a few seconds. An error stays until
 * the next try.
 */
export function useFlash(pending: boolean, clearAfterMs = 4000) {
  const [message, setMessage] = useState<Flash | null>(null);
  useEffect(() => {
    if (pending || message === null || !message.ok) return;
    const timer = window.setTimeout(() => setMessage(null), clearAfterMs);
    return () => window.clearTimeout(timer);
  }, [pending, message, clearAfterMs]);
  return [pending ? null : message, setMessage] as const;
}
