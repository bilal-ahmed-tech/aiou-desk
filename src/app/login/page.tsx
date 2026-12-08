import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 px-4">
      <div className="w-full max-w-sm">
        {/* Card */}
        <div className="rounded-lg border border-neutral-200 bg-white px-8 py-10 shadow-card">
          {/* Brand */}
          <div className="mb-8 text-center">
            <span className="text-2xl font-semibold tracking-tight text-neutral-900">
              AIOU Desk
            </span>
            <p className="mt-1 text-sm text-neutral-500">Sign in to your account</p>
          </div>

          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
