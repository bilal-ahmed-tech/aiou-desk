import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MemberToggle } from "@/components/team/member-toggle";
import { requireActiveUser } from "@/lib/auth";
import { formatPhone } from "@/lib/identity";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  const user = await requireActiveUser();
  if (user.role !== "owner") redirect("/");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, phone, role, is_active")
    .order("role", { ascending: true })
    .order("full_name", { ascending: true });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">Team</h1>
        <p className="mt-1 max-w-xl text-sm text-neutral-600">
          Add a new assistant in Supabase under Authentication, Users. They appear here as soon as they
          have an account, and you can turn their access on or off.
        </p>
      </header>
      {error ? (
        <p role="alert" className="text-sm text-danger-700 dark:text-danger-300">
          The team could not be loaded.
        </p>
      ) : (
        <ul className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-card">
          {data.map((member) => (
            <li key={member.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <div className="min-w-0">
                <p className="font-medium">
                  {member.full_name || "No name yet"}
                  {member.id === user.id ? <span className="ml-2 text-xs text-neutral-600">you</span> : null}
                </p>
                <p className="text-xs text-neutral-600">
                  {member.role === "owner" ? "Owner" : "Assistant"}
                  {member.phone ? `, ${formatPhone(member.phone)}` : ""}
                  {member.role === "assistant" ? (member.is_active ? ", has access" : ", access is off") : ""}
                </p>
              </div>
              {member.role === "assistant" ? (
                <MemberToggle userId={member.id} name={member.full_name || "this person"} active={member.is_active} />
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
