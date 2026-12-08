import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "No access" };

export default function NoAccessPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 px-4">
      <div className="w-full max-w-sm text-center">
        <p className="text-sm font-medium text-neutral-500">403</p>
        <h1 className="mt-2 text-xl font-semibold text-neutral-900">Access denied</h1>
        <p className="mt-2 text-sm text-neutral-500">
          Your account does not have permission to view this page.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/"
            className="rounded bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600"
          >
            Go to dashboard
          </Link>
          <Link
            href="/login"
            className="rounded border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
          >
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
