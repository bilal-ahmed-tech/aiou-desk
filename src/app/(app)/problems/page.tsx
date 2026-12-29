import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ShieldCheck } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Block } from "@/components/skeletons";
import { requireActiveUser } from "@/lib/auth";
import { hoursAgo } from "@/lib/error-log";
import { friendlyError } from "@/lib/errors";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Problems" };

const COPY = "Pages or buttons that failed, newest first. Kept for 90 days. Names, ID card numbers and phone numbers are never saved here.";

/** The errors the app hit, newest first. Only the owner can read them. */
export default async function ProblemsPage() {
  const user = await requireActiveUser();
  if (user.role !== "owner") redirect("/dashboard");

  return (
    <div className="space-y-6 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-300 motion-safe:ease-out-quint">
      <Suspense
        fallback={
          <>
            <header>
              <h1 className="text-xl font-semibold tracking-tight">Problems</h1>
              <p className="mt-1 max-w-xl text-sm text-muted-foreground">{COPY}</p>
            </header>
            <Block className="h-48 rounded-lg" />
          </>
        }
      >
        <ProblemsContent />
      </Suspense>
    </div>
  );
}

async function ProblemsContent() {
  const supabase = await createClient();
  const dayAgo = hoursAgo(24);
  const [list, recent] = await Promise.all([
    supabase
      .from("app_errors")
      .select("id, occurred_at, route, kind, message, digest")
      .order("occurred_at", { ascending: false })
      .limit(100),
    supabase.from("app_errors").select("id", { count: "exact", head: true }).gte("occurred_at", dayAgo),
  ]);
  const error = list.error ?? recent.error;

  return (
    <>
      <header>
        <h1 className="text-xl font-semibold tracking-tight">Problems</h1>
        <p className="mt-1 max-w-xl text-sm text-muted-foreground">
          {error ? "" : `${recent.count ?? 0} in the last 24 hours. `}
          {COPY}
        </p>
      </header>

      {error ? (
        <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
          {friendlyError(error).message}
        </p>
      ) : (list.data ?? []).length === 0 ? (
        <EmptyState icon={ShieldCheck} title="Nothing has gone wrong">
          When a page or button fails, it is listed here with the time and the page it happened on.
        </EmptyState>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border bg-card">
          {(list.data ?? []).map((row) => (
            <li key={row.id} className="space-y-1 px-4 py-3 text-sm">
              <p className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                <span className="font-medium text-foreground">{formatDateTime(row.occurred_at)}</span>
                <span className="font-mono text-xs break-all text-muted-foreground">{row.route}</span>
                <span className="text-xs text-muted-foreground">{row.kind}</span>
              </p>
              <p className="break-words text-foreground">{row.message}</p>
              {row.digest ? (
                <p className="font-mono text-[11px] break-all text-muted-foreground">Reference {row.digest}</p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
