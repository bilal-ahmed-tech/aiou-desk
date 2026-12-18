import type { CurrentUser } from "@/lib/auth";

/** Why a signed-in person is on the no-access page. "ok" means they can use the app after all. */
export type AccessReason = "no-role" | "turned-off" | "ok";

export function accessReason(user: Pick<CurrentUser, "role" | "isActive">): AccessReason {
  if (!user.isActive) return "turned-off";
  if (user.role === null) return "no-role";
  return "ok";
}
