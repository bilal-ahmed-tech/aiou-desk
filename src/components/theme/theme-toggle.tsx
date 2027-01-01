"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";

/**
 * One button that flips between light and dark. Both icons are always in the
 * page and CSS shows the right one, so there is no flash and no waiting for
 * the browser to say which theme is saved. A person who never chose a theme
 * gets their device's setting, and the first press moves to the opposite.
 */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-lg"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      aria-label="Switch colour theme"
      title="Switch colour theme"
      className="relative text-muted-foreground"
    >
      <Sun
        aria-hidden="true"
        className="size-[18px] scale-100 rotate-0 transition-transform duration-200 ease-out-quint motion-reduce:transition-none dark:scale-0 dark:-rotate-90"
      />
      <Moon
        aria-hidden="true"
        className="absolute size-[18px] scale-0 rotate-90 transition-transform duration-200 ease-out-quint motion-reduce:transition-none dark:scale-100 dark:rotate-0"
      />
    </Button>
  );
}
