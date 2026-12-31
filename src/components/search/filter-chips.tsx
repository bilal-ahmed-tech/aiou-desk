import Link from "next/link";
import { SlideIndicator } from "@/components/slide-indicator";
import { ScrollActiveIntoView } from "@/components/scroll-active";
import { cn } from "@/lib/utils";

export interface ChipOption {
  value: string;
  label: string;
}

/**
 * One row of choices drawn as links, so it works without scripts and keeps the other filters.
 * Picking a choice goes back to the first page. The first option is the default and leaves
 * the address clean.
 */
export function FilterChips({
  label,
  param,
  options,
  current,
  basePath,
  keep,
  showLabel = false,
}: {
  /** Also shown above the chips when showLabel is on. */
  label: string;
  /** Show the label above the chips, for a page with several groups side by side. */
  showLabel?: boolean;
  param: string;
  options: readonly ChipOption[];
  current: string;
  basePath: string;
  /** The other filters that are set now, to carry along. */
  keep: Record<string, string>;
}) {
  const hrefFor = (value: string) => {
    const params = new URLSearchParams();
    for (const [key, val] of Object.entries(keep)) {
      if (key !== param && key !== "page" && val !== "") params.set(key, val);
    }
    if (value !== options[0]?.value) params.set(param, value);
    const text = params.toString();
    return text === "" ? basePath : `${basePath}?${text}`;
  };

  return (
    <nav aria-label={label} className="max-w-full">
      {showLabel ? <p className="mb-1 text-xs font-medium text-muted-foreground">{label}</p> : null}
      <div className="chips relative flex w-fit max-w-full flex-nowrap items-center gap-0.5 overflow-x-auto rounded-md bg-muted p-0.5 text-sm sm:flex-wrap sm:overflow-visible scroll-x snap-strip">
        <SlideIndicator />
        {options.map((option) => (
          <Link
            key={option.value}
            href={hrefFor(option.value)}
            aria-current={option.value === current ? "page" : undefined}
            className={cn(
              "rounded-sm px-3 py-1 font-medium whitespace-nowrap transition-colors",
              option.value === current ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option.label}
          </Link>
        ))}
        <ScrollActiveIntoView />
      </div>
    </nav>
  );
}
