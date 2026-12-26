import Link from "next/link";
import {
  CalendarClock,
  CircleCheck,
  ClipboardCheck,
  ListChecks,
  MailWarning,
  MessageSquareWarning,
  ReceiptText,
  NotebookPen,
  Rocket,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { AttentionItem } from "@/lib/dashboard-mappers";
import type { AttentionList } from "@/lib/dashboard";

/** How many lines each mini-card shows before "and N more". */
const ITEMS_SHOWN = 3;

/** Where "see all" goes for each list, when the Admissions page can show exactly that group. */
const SEE_ALL: Partial<Record<AttentionList["key"], string>> = {
  objections: "/admissions?status=objection",
  balances: "/admissions?money=owes",
  advance: "/admissions?status=advance",
  unchecked: "/admissions?flag=check",
  no_news: "/admissions?list=no_news",
  next_year: "/admissions?list=next_year",
  aiou_fees: "/admissions?list=aiou_fees",
};

/**
 * Icon and color for each "needs attention" category.
 */
const ATTENTION_META: Record<
  AttentionList["key"],
  { label: string; icon: LucideIcon; color: string }
> = {
  objections: {
    label: "Objections",
    icon: MessageSquareWarning,
    color: "text-warning-700 dark:text-warning-300",
  },
  unchecked: {
    label: "Awaiting check",
    icon: ClipboardCheck,
    color: "text-warning-700 dark:text-warning-300",
  },
  no_news: {
    label: "No news from AIOU",
    icon: MailWarning,
    color: "text-warning-700 dark:text-warning-300",
  },
  balances: { label: "Balances due", icon: Wallet, color: "text-danger-700 dark:text-danger-300" },
  next_year: {
    label: "Next-year fees",
    icon: CalendarClock,
    color: "text-warning-700 dark:text-warning-300",
  },
  advance: { label: "Advance opening", icon: Rocket, color: "text-primary-text" },
  aiou_fees: {
    label: "AIOU fees to confirm",
    icon: ReceiptText,
    color: "text-warning-700 dark:text-warning-300",
  },
  followups: {
    label: "Follow-ups due",
    icon: NotebookPen,
    color: "text-warning-700 dark:text-warning-300",
  },
};

/**
 * The work queue as ONE card: a row per category that has something to do,
 * each with its count and the most urgent few people. Categories with nothing
 * to do collapse into a single calm line at the bottom, so a quiet day is
 * short and a busy day is still one list.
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
      className={`flex h-full scroll-mt-6 flex-col gap-3 ${className}`}
    >
      <header className="flex items-center justify-between gap-3">
        <h2
          id="attention-heading"
          className="flex items-center gap-2 text-base font-semibold tracking-tight text-foreground"
        >
          <ListChecks aria-hidden="true" className="size-4 text-muted-foreground" />
          Needs attention
        </h2>
        <span
          className={
            todo > 0
              ? "rounded-full bg-warning-50 px-2.5 py-0.5 text-xs font-semibold text-warning-800 tabular-nums dark:text-warning-300"
              : "rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums"
          }
        >
          <span className="sr-only">{todo > 0 ? "To do: " : "All clear: "}</span>
          {todo}
        </span>
      </header>

      <div className="flex flex-1 flex-col rounded-xl border border-border bg-card shadow-card">
        {active.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-8 text-center">
            <CircleCheck
              className="size-7 text-success-700 dark:text-success-300"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-foreground">Nothing needs attention</p>
            <p className="text-sm text-muted-foreground">Problems and follow ups will show up here.</p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {active.map((list) => (
              <AttentionGroup key={list.key} list={list} />
            ))}
          </ul>
        )}

        {active.length > 0 && clear.length > 0 ? (
          <p className="flex items-start gap-2.5 border-t border-border px-4 py-3 text-xs text-muted-foreground">
            <CircleCheck
              className="mt-0.5 size-3.5 shrink-0 text-success-700 dark:text-success-300"
              aria-hidden="true"
            />
            <span>All clear: {clear.map((list) => list.title.toLowerCase()).join(", ")}.</span>
          </p>
        ) : null}
      </div>
    </section>
  );
}

/** One category inside the card: its name and count, then the first few people. */
function AttentionGroup({ list }: { list: AttentionList }) {
  const meta = ATTENTION_META[list.key];
  const Icon = meta.icon;
  const shown = list.items.slice(0, ITEMS_SHOWN);
  const hidden = list.total - shown.length;

  return (
    <li aria-label={list.title} className="px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Icon aria-hidden="true" className={`size-4 shrink-0 ${meta.color}`} />
          {meta.label}
        </h3>
        <span className="shrink-0 rounded-full bg-warning-50 px-2 py-0.5 text-xs font-semibold text-warning-800 tabular-nums dark:text-warning-300">
          <span className="sr-only">To do: </span>
          {list.total}
        </span>
      </div>
      <ul className="mt-2 space-y-1 pl-6">
        {shown.map((item) => (
          <AttentionRow key={item.id} item={item} />
        ))}
      </ul>
      {hidden > 0 ? (
        <p className="mt-1 pl-6 text-xs text-muted-foreground">
          and {hidden} more
          {SEE_ALL[list.key] ? (
            <>
              {" "}
              ·{" "}
              <Link
                href={SEE_ALL[list.key] ?? "/admissions"}
                className="font-medium text-primary-text underline-offset-2 hover:underline"
              >
                See all {list.total}
              </Link>
            </>
          ) : null}
        </p>
      ) : null}
    </li>
  );
}

function AttentionRow({ item }: { item: AttentionItem }) {
  return (
    <li className="py-1">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-2">
        <div className="min-w-0 flex-1">
          {item.href ? (
            <Link
              href={item.href}
              className="cursor-pointer text-sm font-medium text-foreground underline-offset-2 transition-colors hover:text-primary-text hover:underline focus-visible:underline"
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
                className="inline-flex min-h-8 min-w-8 cursor-pointer items-center justify-center text-primary-text underline-offset-2 transition-colors hover:underline focus-visible:underline"
              >
                Call<span className="sr-only"> {item.name}</span>
              </a>
              <a
                href={`https://wa.me/${item.phone.replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-8 min-w-8 cursor-pointer items-center justify-center text-primary-text underline-offset-2 transition-colors hover:underline focus-visible:underline"
              >
                WhatsApp<span className="sr-only"> {item.name} (opens WhatsApp)</span>
              </a>
            </p>
          ) : null}
        </div>
        {item.meta ? (
          <span className="pt-0.5 text-xs text-muted-foreground tabular-nums sm:max-w-[50%] sm:shrink-0 sm:text-right">
            {item.meta}
          </span>
        ) : null}
      </div>
    </li>
  );
}
