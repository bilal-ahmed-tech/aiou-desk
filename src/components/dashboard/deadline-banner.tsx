import { CalendarClock } from "lucide-react";
import { upcomingDeadlines } from "@/lib/deadlines";
import { todayInPakistan } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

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
            <li
              key={n.key}
              className="flex items-center gap-2 rounded-lg border border-warning-300/50 bg-warning-50 px-4 py-2.5 text-sm text-warning-700 dark:border-warning-300/30 dark:bg-warning-300/10 dark:text-warning-300"
            >
              <CalendarClock className="size-4 shrink-0" aria-hidden="true" />
              <span>{n.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
