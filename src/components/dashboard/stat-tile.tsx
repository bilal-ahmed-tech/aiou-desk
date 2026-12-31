import type { LucideIcon } from "lucide-react";
import { CountUp } from "@/components/count-up";

export type Tone = "default" | "positive" | "negative";

const VALUE_TONE: Record<Tone, string> = {
  default: "text-foreground",
  positive: "text-success-700 dark:text-success-300",
  negative: "text-danger-700 dark:text-danger-300",
};

const DELTA_TONE: Record<Tone, string> = {
  default: "text-muted-foreground",
  positive: "text-success-700 dark:text-success-300",
  negative: "text-danger-700 dark:text-danger-300",
};

/** The one figure that leads the page gets the brand colour. */
const LARGE_VALUE_TONE = "text-primary-text";

/**
 * One dashboard figure. `large` is for the single number that leads the page.
 * `delta` is a small "vs last month"-style note with its own tone.
 */
export function StatTile({
  label,
  value,
  hint,
  tone = "default",
  size = "default",
  icon: Icon,
  delta,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: Tone;
  size?: "default" | "large";
  icon?: LucideIcon;
  delta?: { text: string; tone: Tone } | null;
}) {
  const large = size === "large";
  const valueTone = large && tone === "default" ? LARGE_VALUE_TONE : VALUE_TONE[tone];

  return (
    <div
      className={
        large
          ? "lift @container flex h-full min-w-0 flex-col rounded-xl border border-primary/30 bg-primary/5 p-5 shadow-card"
          : "lift @container flex h-full min-w-0 flex-col rounded-xl border border-border bg-card p-4 shadow-card"
      }
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{label}</p>
        {Icon ? <Icon aria-hidden="true" className="size-4 text-muted-foreground" /> : null}
      </div>
      <p
        className={`mt-1 font-mono font-semibold whitespace-nowrap tabular-nums ${
          large ? "text-[clamp(1.125rem,12cqw,1.875rem)]" : "text-[clamp(0.9375rem,12cqw,1.5rem)]"
        } ${valueTone}`}
      >
        <CountUp value={value} />
      </p>
      {delta ? (
        <p className={`mt-1 text-xs font-medium tabular-nums ${DELTA_TONE[delta.tone]}`}>
          {delta.text}
        </p>
      ) : null}
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
