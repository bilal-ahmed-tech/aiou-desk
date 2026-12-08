import { friendlyError, type ErrorKind } from "@/lib/errors";

/** What a server action returns to the screen. Errors are plain messages, never raw exceptions. */
export type ActionResult<T = void> =
  { ok: true; data: T } | { ok: false; error: string; kind: ErrorKind; existingId?: string };

export function ok<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

export function fail(error: unknown): {
  ok: false;
  error: string;
  kind: ErrorKind;
  existingId?: string;
} {
  const friendly = friendlyError(error);
  return friendly.existingId === undefined
    ? { ok: false, error: friendly.message, kind: friendly.kind }
    : { ok: false, error: friendly.message, kind: friendly.kind, existingId: friendly.existingId };
}
