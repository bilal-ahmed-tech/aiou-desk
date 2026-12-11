import Link from "next/link";
import {
  BadgeCheck,
  CalendarClock,
  CircleCheck,
  CircleX,
  ClipboardCheck,
  ListChecks,
  MailWarning,
  MessageSquareWarning,
  ReceiptText,
  Rocket,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { AttentionItem } from "@/lib/dashboard-mappers";
import type { AttentionList } from "@/lib/dashboard";

/** How many lines each mini-card shows before "and N more". */
const ITEMS_SHOWN = 2;

/**
 * Icon and color for each "needs attention" category.
 */
const ATTENTION_META: Record<
  AttentionList["key"],
  { label: string; icon: LucideIcon; color: string }
> = {
  objections: { label: "Objections", icon: MessageSquareWarning, color: "text-warning-700 dark:text-warning-300" },
  unchecked: { label: "Awaiting check", icon: ClipboardCheck, color: "text-warning-700 dark:text-warning-300" },
  no_news: { label: "No news from AIOU", icon: MailWarning, color: "text-warning-700 dark:text-warning-300" },
  balances: { label: "Balances due", icon: Wallet, color: "text-danger-700 dark:text-danger-300" },
  next_year: { label: "Next-year fees", icon: CalendarClock, color: "text-warning-700 dark:text-warning-300" },
  advance: { label: "Advance opening", icon: Rocket, color: "text-primary" },
  aiou_fees: { label: "AIOU fees to confirm", icon: ReceiptText, color: "text-warning-700 dark:text-warning-300" },
};

/**
 * The dashboard's work queue as a grid of mini-cards: every "needs attention"
 * category with its count, icon, and the most urgent few lines. One glance
 * answers "what needs my attention" with visual separation of each category.
 */
export function AttentionPanel({
  lists,
  className = "",
}: {
  lists: readonly AttentionList[];
  className?: string;
}) {
  const active = lists.filter((list) => list.total > 0);
  const clear = lists.filter((list) => list.total === 0);
  const todo = lists.reduce((sum, list) => sum + list.total, 0);

  return (
    <section
      id="attention"
      aria-labelledby="attention-heading"
      className={`flex scroll-mt-6 flex-col ${className}`}
    >
      <header className="flex items-center justify-between gap-3 mb-3">
        <h2 id="attention-heading" className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <ListChecks aria-hidden="true" className="size-4 text-muted-foreground" />
          Needs attention
        </h2>
        <span
          className={
            todo > 0
              ? "rounded-full bg-warning-50 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-warning-800 dark:text-warning-300"
              : "rounded-full border border-border px-2.5 py-0.5 text-xs font-medium tabular-nums text-muted-foreground"
          }
        >
          <span className="sr-only">{todo > 0 ? "To do: " : "All clear: "}</span>
          {todo}
        </span>
      </header>

      {todo === 0 ? (
        <div className="rounded-xl border border-border bg-card px-4 py-5 shadow-card">
          <p className="flex items-center gap-2.5 text-sm text-muted-foreground">
            <CircleCheck
              className="size-4 shrink-0 text-success-700 dark:text-success-300"
              aria-hidden="true"
            />
            Nothing needs attention right now.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {active.map((list) => (
            <AttentionMiniCard key={list.key} list={list} />
          ))}
          {clear.length > 0 && (
            <div className="rounded-xl border border-border bg-card px-4 py-3 shadow-card">
              <p className="flex items-start gap-2.5 text-xs text-muted-foreground">
                <CircleCheck
                  className="mt-0.5 size-3.5 shrink-0 text-success-700 dark:text-success-300"
                  aria-hidden="true"
                />
                <span>
                  All clear: {clear.map((list) => list.title.toLowerCase()).join(", ")}.
                </span>
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/** One mini-card for a single attention category. */
function AttentionMiniCard({ list }: { list: AttentionList }) {
  const meta = ATTENTION_META[list.key];
  const Icon = meta.icon;
  const shown = list.items.slice(0, ITEMS_SHOWN);
  const hidden = list.total - shown.length;

  return (
    <article
      aria-label={list.title}
      className="flex flex-col rounded-xl border border-border bg-card p-4 shadow-card transition-colors hover:border-primary/40"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <Icon
            aria-hidden="true"
            className={`size-5 shrink-0 ${meta.color}`}
          />
          <h3 className="text-sm font-semibold text-foreground">{meta.label}</h3>
        </div>
        <span className="shrink-0 rounded-full bg-warning-50 px-2 py-0.5 text-xs font-semibold tabular-nums text-warning-800 dark:text-warning-300">
          <span className="sr-only">To do: </span>
          {list.total}
        </span>
      </div>
      <ul className="mt-3 space-y-2">
        {shown.map((item) => (
          <AttentionRow key={item.id} item={item} />
        ))}
      </ul>
      {hidden > 0 ? (
        <p className="mt-2 text-xs text-muted-foreground">and {hidden} more</p>
      ) : null}
    </article>
  );
}

function AttentionRow({ item }: { item: AttentionItem }) {
  return (
    <li className="py-1">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          {item.href ? (
            <Link
              href={item.href}
              className="text-sm font-medium text-foreground underline-offset-2 transition-colors hover:text-primary hover:underline focus-visible:underline cursor-pointer"
            >
              {item.name}
              <span className="sr-only">, open admission</span>
            </Link>
          ) : (
            <p className="text-sm font-medium text-foreground">{item.name}</p>
          )}
          {item.detail ? (
            <p className="truncate text-xs text-muted-foreground">{item.detail}</p>
          ) : null}
          {item.phone ? (
            <p className="mt-0.5 flex gap-3 text-xs">
              <a
                href={`tel:${item.phone}`}
                className="text-primary underline-offset-2 transition-colors hover:underline focus-visible:underline cursor-pointer"
              >
                Call<span className="sr-only"> {item.name}</span>
              </a>
              <a
                href={`https://wa.me/${item.phone.replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline-offset-2 transition-colors hover:underline focus-visible:underline cursor-pointer"
              >
                WhatsApp<span className="sr-only"> {item.name} (opens WhatsApp)</span>
              </a>
            </p>
          ) : null}
        </div>
        {item.meta ? (
          <span className="shrink-0 pt-0.5 text-xs whitespace-nowrap text-muted-foreground tabular-nums">
            {item.meta}
          </span>
        ) : null}
      </div>
    </li>
  );
}
