import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { logout } from "@/app/login/actions";
import { DeskLogo } from "@/components/brand/desk-logo";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { needsSecondStep } from "@/lib/two-step";
import { TwoStepForm } from "./form";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Two-step sign-in", robots: { index: false, follow: false } };

async function Gate() {
  await requireUser();
  // Nothing to do here when the code was already entered or is not needed.
  if (!(await needsSecondStep())) redirect("/dashboard");
  return (
    <>
      <h1 className="mt-6 text-xl font-semibold tracking-tight">Enter your code</h1>
      <p className="mt-2 mb-6 text-sm leading-relaxed text-muted-foreground">
        Open your authenticator app and type the six digits it shows for AIOU Desk.
      </p>
      <TwoStepForm />
    </>
  );
}

export default function TwoStepPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-10 text-foreground">
      <Card raised className="w-full max-w-sm p-6 sm:p-8">
        <DeskLogo size={24} />
        <Suspense>
          <Gate />
        </Suspense>
        <form action={logout} className="mt-4">
          <Button type="submit" variant="ghost" size="sm" className="w-full">
            Sign out instead
          </Button>
        </form>
      </Card>
    </main>
  );
}
