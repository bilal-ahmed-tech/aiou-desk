import { CalendarClock } from "lucide-react";
import { upcomingDeadlines } from "@/lib/deadlines";
import { todayInPakistan } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { Alert } from "@/components/ui/alert";

/** AIOU last dates that are close. Shows nothing when there are none or they cannot be loaded. */
export async function DeadlineBanner() {
  const supabase = await createClient();
  const today = todayInPakistan(new Date());
  const { data, error } = await supabase
    .from("session_deadlines")
    .select("session_code, admissions_close_on, fees_close_on")
    .or(`admissions_close_on.gte.${today},fees_close_on.gte.${today}`);
  if (error) return null;
  const notices = upcomingDeadlines(data, today);
  if (notices.length === 0) return null;
  return (
    // The gap below is padding inside the opening box (not a margin), so it opens together with the notice.
    <div className="grow-in mb-0!">
      <div className="min-h-0 overflow-hidden pb-5">
        <ul aria-label="Coming AIOU last dates" className="space-y-2">
          {notices.map((n) => (
            <li key={n.key}>
              <Alert variant="warning" icon={CalendarClock} role="note" className="items-center px-4">
                {n.text}
              </Alert>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
