"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "cn";

const OPTIONS: readonly { value: "light" | "dark" | "system"; label: string; Icon: LucideIcon }[] = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "system", label: "System", Icon: Monitor },
];

// The saved theme is only known in the browser, so nothing is marked as chosen until then.
const subscribe = () => () => {};
const useMounted = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

/** Light, Dark or System. With `compact`, only the icons show. */
export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();

  return (
    <div
      role="radiogroup"
      aria-label="Colour theme"
      className="flex items-center gap-0.5 rounded-md bg-neutral-100 p-0.5"
    >
      {OPTIONS.map(({ value, label, Icon }) => {
        const chosen = mounted && theme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={chosen}
            aria-label={compact ? label : undefined}
            title={label}
            onClick={() => setTheme(value)}
            className={cn(
              "flex h-7 flex-1 items-center justify-center gap-1.5 rounded-sm px-2 text-xs font-medium",
              chosen
                ? "bg-card text-neutral-900 shadow-card"
                : "text-neutral-600 hover:bg-neutral-200 hover:text-neutral-900",
            )}
          >
            <Icon className="size-3.5" aria-hidden="true" />
            {compact ? null : <span>{label}</span>}
          </button>
        );
      })}
    </div>
  );
}
