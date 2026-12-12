import type { VoucherDetailGroup } from "@/lib/voucher";

/**
 * The student and programme facts at the top of a voucher or statement: a titled box for
 * each, with every fact on its own labelled line. Shown side by side where there is room.
 */
export function DetailGrid({ groups }: { groups: readonly (VoucherDetailGroup | null)[] }) {
  const shown = groups.filter((group): group is VoucherDetailGroup => group !== null);
  if (shown.length === 0) return null;
  return (
    <div className={`mt-5 grid gap-3 ${shown.length > 1 ? "sm:grid-cols-2" : ""}`}>
      {shown.map((group) => (
        <section key={group.title} className="rounded-md border border-neutral-300 px-4 py-3">
          <h3 className="text-sm font-semibold">{group.title}</h3>
          <dl className="mt-2 space-y-1.5 text-sm">
            {group.rows.map((row) => (
              <div key={row.label}>
                <dt className="text-xs text-neutral-600">{row.label}</dt>
                <dd className="font-medium break-words">{row.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
