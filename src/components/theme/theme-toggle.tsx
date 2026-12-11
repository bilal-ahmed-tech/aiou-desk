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

/**
 * Light, Dark or System. With `compact`, only the icons show. The chosen
 * option is a filled primary chip so the active theme is unmistakable in
 * both light and dark mode.
 */
export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();

  return (
    <div
      role="radiogroup"
      aria-label="Colour theme"
      className="flex items-center gap-0.5 rounded-md bg-muted p-0.5"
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
              "flex items-center justify-center gap-1.5 rounded-sm font-medium transition-colors duration-150 ease-out",
              compact ? "size-7" : "h-7 px-2.5 text-xs",
              chosen
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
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
