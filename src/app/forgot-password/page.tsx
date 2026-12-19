import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PublicHeader } from "@/components/public/public-header";
import { RecoverForm } from "./recover-form";

export const metadata: Metadata = { title: "Owner password recovery", robots: { index: false, follow: false } };

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <PublicHeader current="login" />
      <main id="main" className="flex flex-1 items-start justify-center px-4 py-10 sm:py-16">
        <div className="w-full max-w-sm">
          <Link
            href="/login"
            className="inline-flex min-h-8 items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            Back to sign in
          </Link>
          <h1 className="mt-8 text-2xl font-semibold tracking-tight">Owner password recovery</h1>
          <p className="mt-2 mb-8 text-sm leading-relaxed text-muted-foreground">
            Use one of your printed recovery codes to choose a new password. Assistants cannot use this page: ask the
            owner to reset your password from the Team page.
          </p>
          <RecoverForm />
          <p className="mt-8 text-sm leading-relaxed text-muted-foreground">
            No codes? As the project owner you can set a new password in the Supabase dashboard, under Authentication,
            then Users.
          </p>
        </div>
      </main>
    </div>
  );
}
