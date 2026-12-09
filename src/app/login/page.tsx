import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AiouLogo } from "@/components/brand/aiou-logo";
import { MockImage } from "@/components/media/mock-image";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="grid min-h-screen bg-neutral-50 lg:grid-cols-2">
      <div className="flex flex-col justify-between px-6 py-8 sm:px-12">
        <Link href="/" className="inline-flex w-fit items-center gap-3">
          <AiouLogo height={36} />
          <span className="text-lg font-semibold tracking-tight">AIOU Desk</span>
        </Link>
        <div className="mx-auto w-full max-w-sm py-12">
          <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
          <p className="mt-1 mb-6 text-sm text-neutral-600">Use the account the owner gave you.</p>
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
        <p className="text-xs text-neutral-600">Having trouble? Ask the owner to reset your password.</p>
      </div>
      <div className="hidden items-center justify-center border-l border-neutral-200 bg-neutral-100 p-12 lg:flex">
        <div className="w-full max-w-lg">
          <MockImage
            file="login-side.png"
            width={1200}
            height={1400}
            alt="Tall mockup of the AIOU Desk dashboard on a laptop, showing the all-months totals and the needs-attention list."
          />
        </div>
      </div>
    </main>
  );
}
