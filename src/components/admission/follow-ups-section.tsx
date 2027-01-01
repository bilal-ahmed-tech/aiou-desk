import { MessageCircle } from "lucide-react";
import { AddFollowUp, DoneFollowUp } from "@/components/admission/follow-up-controls";
import { SectionShell } from "@/components/admission/section-shell";
import { buttonVariants } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { whatsappMessageUrl } from "@/lib/identity";
import { createClient } from "@/lib/supabase/server";
import { InlineError } from "@/components/ui/alert";

/**
 * Notes about calls and promises, with an optional day to look again, and two WhatsApp messages
 * (a reminder for a balance, a note that a payment was received) that open ready to send.
 */
export async function FollowUpsSection({
  admissionId,
  today,
  whatsapp,
  reminder,
  received,
}: {
  admissionId: string;
  today: string;
  /** The student's WhatsApp number, or null when there is none. */
  whatsapp: string | null;
  /** Message text when a balance is due, otherwise null. */
  reminder: string | null;
  /** Message text for the latest payment, otherwise null. */
  received: string | null;
}) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("follow_ups")
    .select("id, note, due_on, done_at, created_at")
    .eq("admission_id", admissionId)
    .order("created_at", { ascending: false })
    .limit(50);

  const links = [
    { label: "Remind about balance", text: reminder },
    { label: "Message: payment received", text: received },
  ].filter((l): l is { label: string; text: string } => l.text !== null);

  return (
    <SectionShell id="follow-ups-heading" title="Follow-ups">
      {whatsapp !== null && links.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {links.map((l) => (
            <a
              key={l.label}
              href={whatsappMessageUrl(whatsapp, l.text)}
              target="_blank"
              rel="noopener noreferrer"
              className={`${buttonVariants({ variant: "outline", size: "sm" })} h-auto min-h-8 max-w-full whitespace-normal py-1 text-left`}
            >
              <MessageCircle aria-hidden="true" />
              {l.label}
              <span className="sr-only"> on WhatsApp (opens WhatsApp)</span>
            </a>
          ))}
        </div>
      ) : null}
      <AddFollowUp admissionId={admissionId} today={today} />
      {error ? (
        <InlineError>
          The follow-ups could not be loaded.
        </InlineError>
      ) : data.length === 0 ? (
        <p className="text-sm text-muted-foreground">No notes yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {data.map((f) => {
            const late = f.done_at === null && f.due_on !== null && f.due_on < today;
            return (
              <li key={f.id} className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 py-2.5 text-sm first:pt-0 last:pb-0">
                <div className="min-w-0 flex-1 basis-48">
                  <p className={f.done_at ? "text-muted-foreground" : "text-foreground"}>{f.note}</p>
                  <p className="text-xs text-muted-foreground">
                    Added {formatDate(f.created_at)}
                    {f.done_at
                      ? `, done ${formatDate(f.done_at)}`
                      : f.due_on
                        ? `, remind on ${formatDate(f.due_on)}`
                        : ""}
                    {late ? <span className="font-medium text-danger-700 dark:text-danger-300">{" (late)"}</span> : null}
                  </p>
                </div>
                {f.done_at ? null : <DoneFollowUp admissionId={admissionId} followUpId={f.id} />}
              </li>
            );
          })}
        </ul>
      )}
    </SectionShell>
  );
}
