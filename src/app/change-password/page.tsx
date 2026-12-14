import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { logout } from "@/app/login/actions";
import { AiouLogo } from "@/components/brand/aiou-logo";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { ChangeForm } from "./change-form";

export const metadata: Metadata = { title: "Change password" };

async function Gate() {
  const user = await requireUser();
  return (
    <>
      <h1 className="mt-6 text-xl font-semibold tracking-tight">
        {user.mustChangePassword ? "Choose a new password" : "Change your password"}
      </h1>
      <p className="mt-2 mb-6 text-sm leading-relaxed text-muted-foreground">
        {user.mustChangePassword
          ? "The owner gave you a temporary password. Choose your own now. You will sign in again after."
          : "Your other devices will be signed out, and you will sign in again here."}
      </p>
      <ChangeForm />
      {user.mustChangePassword ? null : (
        <Link
          href="/dashboard"
          className="mt-4 inline-flex min-h-8 w-full items-center justify-center text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
        >
          Cancel
        </Link>
      )}
    </>
  );
}

export default function ChangePasswordPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-10 text-foreground">
      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-6 shadow-card sm:p-8">
        <div className="flex items-center gap-2.5">
          <AiouLogo height={28} />
          <span className="text-[15px] font-semibold tracking-tight">AIOU Desk</span>
        </div>
        <Suspense>
          <Gate />
        </Suspense>
        <form action={logout} className="mt-4">
          <Button type="submit" variant="ghost" size="sm" className="w-full">
            Sign out instead
          </Button>
        </form>
      </div>
    </main>
  );
}
