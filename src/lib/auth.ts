import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { UserRole } from "@/data/labels";
import { createClient } from "@/lib/supabase/server";
import { needsSecondStep } from "@/lib/two-step";

export interface CurrentUser {
  id: string;
  email: string;
  fullName: string;
  /** Null when the person has signed in but has no profile yet. */
  role: UserRole | null;
  isActive: boolean;
  /** True after the owner reset this password: they must choose their own before doing anything. */
  mustChangePassword: boolean;
}

export interface ActiveUser extends CurrentUser {
  role: UserRole;
  isActive: true;
}

/**
 * The signed-in person and their role, or null when nobody is signed in.
 * Asked for many times in one request, it only looks them up once.
 * Call it only inside a component wrapped in <Suspense>.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  // Wait for a real request first: checking the sign-in reads the clock.
  await connection();

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) return null;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("full_name, role, is_active, must_change_password")
    .eq("id", claims.sub)
    .maybeSingle();

  // A failed lookup must not look like "no access". Let the error page handle it.
  if (error) {
    throw new Error("Could not load your profile.");
  }

  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : "",
    fullName: profile?.full_name ?? "",
    role: profile?.role ?? null,
    isActive: profile?.is_active ?? false,
    mustChangePassword: profile?.must_change_password ?? false,
  };
});

/** The signed-in person, or send them to the sign-in page. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** An active person with a role, or send them to the "no access" page. */
export async function requireActiveUser(): Promise<ActiveUser> {
  const user = await requireUser();
  if (user.role === null || !user.isActive) redirect("/no-access");
  // A reset password is only good for choosing a new one.
  if (user.mustChangePassword) redirect("/change-password");
  // The owner may have two-step sign-in on. A password alone is then not enough to do anything.
  if (user.role === "owner" && (await needsSecondStep())) redirect("/two-step");
  return { ...user, role: user.role, isActive: true };
}
