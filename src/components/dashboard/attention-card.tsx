import Link from "next/link";
import type { AttentionList } from "@/lib/dashboard";

export function AttentionCard({ list }: { list: AttentionList }) {
  const hidden = list.total - list.items.length;
  const hasWork = list.total > 0;

  return (
    <section
      aria-labelledby={`attention-${list.key}`}
      className="rounded-lg border border-neutral-200 bg-card"
    >
      <header className="flex items-center justify-between gap-3 border-b border-neutral-200 px-4 py-3">
        <h3 id={`attention-${list.key}`} className="text-sm font-semibold">
          {list.title}
        </h3>
        <span
          className={
            hasWork
              ? "rounded-full bg-warning-700 px-2.5 py-0.5 text-xs font-semibold text-white"
              : "rounded-full border border-neutral-300 px-2.5 py-0.5 text-xs font-medium text-neutral-600"
          }
        >
          <span className="sr-only">Total: </span>
          {list.total}
        </span>
      </header>

      {hasWork ? (
        <ul className="divide-y divide-neutral-100">
          {list.items.map((item) => (
            <li key={item.id} className="px-4 py-2.5">
              {item.href ? (
                <Link
                  href={item.href}
                  className="text-sm font-medium underline-offset-2 hover:underline focus-visible:underline"
                >
                  {item.name}
                  <span className="sr-only">, open admission</span>
                </Link>
              ) : (
                <p className="text-sm font-medium">{item.name}</p>
              )}
              {item.detail ? <p className="text-xs text-neutral-700">{item.detail}</p> : null}
              {item.meta ? <p className="text-xs text-neutral-600">{item.meta}</p> : null}
              {item.phone ? (
                <p className="mt-1 flex gap-3 text-xs">
                  <a href={`tel:${item.phone}`} className="underline-offset-2 hover:underline">
                    Call<span className="sr-only"> {item.name}</span>
                  </a>
                  <a
                    href={`https://wa.me/${item.phone.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline-offset-2 hover:underline"
                  >
                    WhatsApp<span className="sr-only"> {item.name} (opens WhatsApp)</span>
                  </a>
                </p>
              ) : null}
            </li>
          ))}
          {hidden > 0 ? (
            <li className="px-4 py-2 text-xs text-neutral-600">and {hidden} more</li>
          ) : null}
        </ul>
      ) : (
        <p className="px-4 py-4 text-sm text-neutral-600">{list.empty}</p>
      )}
    </section>
  );
}
