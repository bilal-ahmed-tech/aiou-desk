export type Tone = "default" | "positive" | "negative";

const VALUE_TONE: Record<Tone, string> = {
  default: "text-neutral-900",
  positive: "text-success-700",
  negative: "text-danger-700",
};

export function StatTile({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: Tone;
}) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4">
      <p className="text-sm text-neutral-600">{label}</p>
      <p className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${VALUE_TONE[tone]}`}>
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs text-neutral-600">{hint}</p> : null}
    </div>
  );
}
