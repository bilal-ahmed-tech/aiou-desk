import type { ReactNode } from "react";

/**
 * A wide table does not fit a phone, and scrolling sideways hides the money columns. On phones the
 * same rows are shown as a stacked list instead. Pair it with a table wrapped in
 * `<div className="hidden sm:block">`, so tablets and desktops keep the table.
 */
export function PhoneList({
  label,
  children,
  until = "sm",
}: {
  label: string;
  children: ReactNode;
  /** The width where the table takes over. Pages beside the sidebar use "lg": from 768px the sidebar takes 240px, which leaves a tablet only about 500px. */
  until?: "sm" | "md" | "lg" | "xl" | "2xl";
}) {
  return (
    <ul aria-label={label} className={`divide-y divide-border ${{ sm: "sm:hidden", md: "md:hidden", lg: "lg:hidden", xl: "xl:hidden", "2xl": "2xl:hidden" }[until]}`}>
      {children}
    </ul>
  );
}

export function PhoneRow({
  title,
  end,
  meta,
  children,
}: {
  /** The main line, usually the student's name or what the row is. */
  title: ReactNode;
  /** The figure that matters most, shown on the right of the main line. */
  end?: ReactNode;
  /** One muted line under the title: date, method, programme. */
  meta?: ReactNode;
  /** Anything else for this row, such as actions. */
  children?: ReactNode;
}) {
  return (
    <li className="px-4 py-3 text-sm">
      <div className="flex items-baseline justify-between gap-3">
        <div className="min-w-0 font-medium text-foreground [overflow-wrap:anywhere]">{title}</div>
        {end === undefined ? null : <div className="shrink-0 text-right font-mono tabular-nums">{end}</div>}
      </div>
      {meta === undefined ? null : <div className="mt-1 text-xs text-muted-foreground [overflow-wrap:anywhere]">{meta}</div>}
      {children}
    </li>
  );
}
