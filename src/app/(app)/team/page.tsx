import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Users } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Block } from "@/components/skeletons";
import { AddMember } from "@/components/team/add-member";
import { ResetPassword } from "@/components/team/reset-password";
import { MemberToggle } from "@/components/team/member-toggle";
import { Badge } from "@/components/ui/badge";
import { requireActiveUser } from "@/lib/auth";
import { formatPhone } from "@/lib/identity";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  const user = await requireActiveUser();
  if (user.role !== "owner") redirect("/dashboard");

  return (
    <div className="space-y-6 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-300 motion-safe:ease-out-quint">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Team</h1>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Assistants can add students, record payments and upload documents. You can turn their access on or off.
          </p>
        </div>
        <AddMember />
      </header>
      <Suspense fallback={<Block className="h-48 rounded-lg" />}>
        <TeamList currentUserId={user.id} />
      </Suspense>
    </div>
  );
}

async function TeamList({ currentUserId }: { currentUserId: string }) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, phone, role, is_active")
    .order("role", { ascending: true })
    .order("full_name", { ascending: true });

  return (
    <>
      {error ? (
        <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
          The team could not be loaded.
        </p>
      ) : data.length === 0 ? (
        <EmptyState icon={Users} title="No team members">
          Add an assistant so they can record enrolments and payments.
        </EmptyState>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border bg-card">
          {data.map((member) => (
            <li key={member.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3 text-sm">
              <div className="min-w-0">
                <p className="font-medium">
                  {member.full_name || "No name yet"}
                  {member.id === currentUserId ? <span className="ml-2 text-xs text-muted-foreground">you</span> : null}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <Badge variant={member.role === "owner" ? "secondary" : "outline"}>
                    {member.role === "owner" ? "Owner" : "Assistant"}
                  </Badge>
                  {member.role === "assistant" ? (
                    member.is_active ? (
                      <Badge
                        variant="outline"
                        className="border-success-700/40 text-success-700 dark:text-success-300"
                      >
                        Access on
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-neutral-500">
                        Access off
                      </Badge>
                    )
                  ) : null}
                  {member.phone ? (
                    <span className="text-xs text-muted-foreground">{formatPhone(member.phone)}</span>
                  ) : null}
                </div>
              </div>
              {member.role === "assistant" ? (
                <div className="flex flex-wrap items-start gap-2 sm:justify-end">
                  <ResetPassword userId={member.id} name={member.full_name || "this person"} />
                  <MemberToggle userId={member.id} name={member.full_name || "this person"} active={member.is_active} />
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
