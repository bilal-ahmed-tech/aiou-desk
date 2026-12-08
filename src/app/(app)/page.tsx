import type { Metadata } from "next";
import { requireActiveUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { StatTile } from "@/components/dashboard/stat-tile";
import { AttentionCard } from "@/components/dashboard/attention-card";
import { MonthSwitcher } from "@/components/dashboard/month-switcher";

export const metadata: Metadata = { title: "Dashboard" };

interface PageProps {
  searchParams: Promise<{ month?: string }>;
}

/** Parse "YYYY-MM" or fall back to current month. */
function parseMonth(raw: string | undefined): { year: number; month: number } {
  if (raw && /^\d{4}-\d{2}$/.test(raw)) {
    const [y, m] = raw.split("-").map(Number);
    return { year: y, month: m };
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

export default async function DashboardPage({ searchParams }: PageProps) {
  const [user, sp] = await Promise.all([requireActiveUser(), searchParams]);
  const { year, month } = parseMonth(sp.month);

  const supabase = await createClient();

  /* ── Stats ─────────────────────────────────────────────────────── */
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const end = new Date(year, month, 0).toISOString().slice(0, 10); // last day

  const [{ count: totalStudents }, { count: monthEnrolled }, { count: pendingPayments }] =
    await Promise.all([
      supabase
        .from("students")
        .select("*", { count: "exact", head: true }),
      supabase
        .from("enrolments")
        .select("*", { count: "exact", head: true })
        .gte("created_at", start)
        .lte("created_at", end),
      supabase
        .from("enrolments")
        .select("*", { count: "exact", head: true })
        .eq("payment_status", "pending"),
    ]);

  /* ── Attention items ────────────────────────────────────────────── */
  const { data: pendingItems } = await supabase
    .from("enrolments")
    .select("id, students(name), programme_code, semester")
    .eq("payment_status", "pending")
    .order("created_at", { ascending: false })
    .limit(5);

  const attentionItems = (pendingItems ?? []).map((e) => ({
    id: e.id,
    label: `${(e.students as { name: string } | null)?.name ?? "—"} · ${e.programme_code} · Sem ${e.semester}`,
  }));

  /* ── Month label ────────────────────────────────────────────────── */
  const monthLabel = new Date(year, month - 1).toLocaleString("en-PK", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-neutral-900">Dashboard</h1>
          <p className="mt-0.5 text-sm text-neutral-500">
            Welcome back, {user.name ?? user.email}
          </p>
        </div>
        <MonthSwitcher year={year} month={month} />
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile label="Total Students" value={totalStudents ?? 0} />
        <StatTile
          label={`Enrolments · ${monthLabel}`}
          value={monthEnrolled ?? 0}
          tone="positive"
        />
        <StatTile
          label="Pending Payments"
          value={pendingPayments ?? 0}
          tone={pendingPayments ? "negative" : "default"}
        />
      </div>

      {/* Attention */}
      {attentionItems.length > 0 && (
        <AttentionCard
          title="Needs Attention"
          items={attentionItems}
          hasWork={true}
        />
      )}
    </div>
  );
}
