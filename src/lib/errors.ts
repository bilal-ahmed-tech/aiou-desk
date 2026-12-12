/**
 * Turns database and network errors into messages a teacher can understand.
 *
 * Messages that our own database functions raise (for example "Only the owner can cancel a
 * payment.") are already plain English and are shown as they are. Anything else is replaced
 * with a general message, so internal details never reach the screen.
 */

export type ErrorKind = "validation" | "permission" | "duplicate" | "auth" | "network" | "unknown";

export interface FriendlyError {
  message: string;
  kind: ErrorKind;
  /** For "A student with this CNIC already exists": the id of the existing student. */
  existingId?: string;
}

interface DbErrorLike {
  message?: string;
  code?: string;
  details?: string | null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const GENERAL = "Something went wrong. Please try again.";
const NO_PERMISSION = "You do not have permission to do that.";
const NOT_VALID = "Some of the information is not valid. Please check it and try again.";
const BAD_FORMAT = "Some of the information is not in the right format.";
const ALREADY_EXISTS = "This already exists.";
const LINKED = "This record is linked to other records.";
const SESSION_ENDED = "Your session has ended. Please sign in again.";
const OFFLINE = "Could not reach the server. Check the internet connection and try again.";

/** Our database messages say "void"; the app says "cancel", so the two never disagree. */
function plainer(message: string): string {
  return message
    .replace(/\bVoiding\b/g, "Cancelling")
    .replace(/\bvoiding\b/g, "cancelling")
    .replace(/\bVoided\b/g, "Cancelled")
    .replace(/\bvoided\b/g, "cancelled")
    .replace(/\bVoid\b/g, "Cancel")
    .replace(/\bvoid\b/g, "cancel");
}

function asDbError(error: unknown): DbErrorLike {
  if (typeof error === "string") return { message: error };
  if (typeof error === "object" && error !== null) return error as DbErrorLike;
  return {};
}

export function friendlyError(error: unknown): FriendlyError {
  const { message = "", code = "", details = null } = asDbError(error);

  if (/jwt|not authenticated|invalid claim/i.test(message)) {
    return { message: SESSION_ENDED, kind: "auth" };
  }
  if (/failed to fetch|fetch failed|network|econnrefused|enotfound/i.test(message) && code === "") {
    return { message: OFFLINE, kind: "network" };
  }

  switch (code) {
    case "P0001": // raised by our own database functions
      return { message: message ? plainer(message) : GENERAL, kind: "validation" };
    case "42501":
      if (/permission denied|row-level security/i.test(message) || message === "") {
        return { message: NO_PERMISSION, kind: "permission" };
      }
      return { message: plainer(message), kind: "permission" };
    case "23505": {
      if (message === "" || /duplicate key value/i.test(message)) {
        return { message: ALREADY_EXISTS, kind: "duplicate" };
      }
      const existingId = typeof details === "string" && UUID.test(details) ? details : undefined;
      return existingId === undefined
        ? { message, kind: "duplicate" }
        : { message, kind: "duplicate", existingId };
    }
    case "23514":
    case "23502":
      return { message: NOT_VALID, kind: "validation" };
    case "23503":
      return { message: LINKED, kind: "validation" };
    case "22P02":
    case "22007":
    case "22008":
    case "22003":
      return { message: BAD_FORMAT, kind: "validation" };
    default:
      return { message: GENERAL, kind: "unknown" };
  }
}
