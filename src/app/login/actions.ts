"use server";

import { redirect } from "next/navigation";
import { EXPIRED_TEMP } from "@/lib/password-flow";
import { createClient } from "@/lib/supabase/server";

export async function signIn(formData: FormData) {
  const email = formData.get("email");
  const password = formData.get("password");

  if (typeof email !== "string" || typeof password !== "string") {
    redirect(`/login?error=${encodeURIComponent("Enter your email and password.")}`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    redirect(`/login?error=${encodeURIComponent("The email or password is not right.")}`);
  }

  // A temporary password from the owner only works for a limited time, and only to choose a new one.
  const { data: userData } = await supabase.auth.getUser();
  if (userData.user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("must_change_password, temp_password_expires_at")
      .eq("id", userData.user.id)
      .maybeSingle();
    if (profile?.must_change_password) {
      const expires = profile.temp_password_expires_at;
      if (expires !== null && new Date(expires).getTime() < Date.now()) {
        await supabase.auth.signOut();
        redirect(`/login?error=${encodeURIComponent(EXPIRED_TEMP)}`);
      }
      redirect("/change-password");
    }
  }

  redirect("/dashboard");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
