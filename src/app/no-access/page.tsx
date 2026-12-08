import type { Metadata } from "next";
import { logout } from "@/app/login/actions";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "No access" };

export default function NoAccessPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-50 px-4">
      <div className="w-full max-w-sm rounded-lg border border-neutral-200 bg-card p-6 shadow-card">
        <h1 className="text-xl font-semibold tracking-tight">No access yet</h1>
        <p className="mt-2 mb-6 text-sm text-neutral-600">
          You are signed in, but your account has not been given a role, or it has been turned off.
          Ask the owner to set it up.
        </p>
        <form action={logout}>
          <Button type="submit" variant="outline" className="w-full">
            Sign out
          </Button>
        </form>
      </div>
    </main>
  );
}
