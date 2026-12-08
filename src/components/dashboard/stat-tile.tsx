export type Tone = "default" | "positive" | "negative";

const VALUE_TONE: Record<Tone, string> = {
  default: "text-neutral-900",
  positive: "text-success-700 dark:text-success-300",
  negative: "text-danger-700 dark:text-danger-300",
};

/** `large` is for the one figure on a page that matters most. */
export function StatTile({
  label,
  value,
  hint,
  tone = "default",
  size = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: Tone;
  size?: "default" | "large";
}) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-card p-4">
      <p className="text-sm text-neutral-600">{label}</p>
      <p
        className={`mt-1 font-mono font-semibold tabular-nums ${
          size === "large" ? "text-3xl" : "text-xl"
        } ${VALUE_TONE[tone]}`}
      >
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs text-neutral-600">{hint}</p> : null}
    </div>
  );
}
