"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CornerDownLeft, Search } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

const OPEN_EVENT = "aiou:open-palette";

/** Press G, then the letter, to go straight to a page. Shown next to each page in the palette. */
const GO_KEYS: Record<string, string> = {
  "/dashboard": "d",
  "/enrolments/new": "n",
  "/admissions": "a",
  "/students": "s",
  "/payments": "p",
  "/ledger": "l",
  "/reports": "r",
  "/team": "t",
};

interface Command {
  id: string;
  group: "Go to" | "Search";
  label: string;
  href: string;
  keys?: string | undefined;
}

function typingInside(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
}

/** Is this a Mac, where the shortcut is ⌘K rather than Ctrl K? Decided after the page loads, in a box of fixed width. */
function useIsMac(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => /Mac|iPhone|iPad/.test(navigator.platform),
    () => false,
  );
}

/** The button that opens the palette. It looks like a search box on a wide screen and an icon on a phone. */
export function PaletteTrigger({ compact = false }: { compact?: boolean }) {
  const mac = useIsMac();
  const open = () => window.dispatchEvent(new Event(OPEN_EVENT));
  if (compact) {
    return (
      <button
        type="button"
        onClick={open}
        aria-label="Search and jump to a page"
        className="flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 ease-out-quint hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <Search aria-hidden="true" className="size-[18px]" />
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={open}
      aria-label="Search and jump to a page"
      className="flex h-9 w-56 items-center gap-2 rounded-md border border-border bg-card px-3 text-sm text-muted-foreground transition-colors duration-150 ease-out-quint hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <Search aria-hidden="true" className="size-4 shrink-0" />
      <span className="flex-1 truncate text-left">Search or jump to</span>
      <kbd className="inline-block min-w-[3.25rem] rounded border border-border bg-muted px-1.5 py-0.5 text-center font-sans text-[11px] leading-none">
        {mac ? "⌘ K" : "Ctrl K"}
      </kbd>
    </button>
  );
}

/**
 * Press Ctrl K (⌘ K on a Mac) anywhere to search or jump to a page, or press G then a letter to go straight there.
 * It lists the pages this person may open, and turns what is typed into a student or admission search.
 */
export function CommandPalette({ items }: { items: readonly { href: string; label: string }[] }) {
  const router = useRouter();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const commands = useMemo<Command[]>(() => {
    const q = query.trim();
    const pages: Command[] = items
      .filter((item) => item.label.toLowerCase().includes(q.toLowerCase()))
      .map((item) => ({ id: item.href, group: "Go to", label: item.label, href: item.href, keys: GO_KEYS[item.href] }));
    if (q === "") return pages;
    const search: Command[] = [
      { id: "find-students", group: "Search", label: `Find students named “${q}”`, href: `/students?q=${encodeURIComponent(q)}` },
      { id: "find-admissions", group: "Search", label: `Find admissions for “${q}”`, href: `/admissions?q=${encodeURIComponent(q)}` },
    ];
    return [...search, ...pages];
  }, [items, query]);

  const go = useCallback(
    (href: string) => {
      setOpen(false);
      router.push(href);
    },
    [router],
  );

  // Ctrl K / ⌘ K opens and closes it; the buttons in the header ask for it with an event.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((value) => !value);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
  }, []);

  // G, then a letter within a second: go to that page. Never while typing or while the palette is open.
  useEffect(() => {
    let armed = false;
    let timer: number | undefined;
    const byKey = new Map(items.filter((i) => GO_KEYS[i.href]).map((i) => [GO_KEYS[i.href], i.href]));
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typingInside(e.target) || document.querySelector("[role='dialog']")) return;
      const key = e.key.toLowerCase();
      if (!armed) {
        if (key === "g") {
          armed = true;
          timer = window.setTimeout(() => (armed = false), 1000);
        }
        return;
      }
      armed = false;
      window.clearTimeout(timer);
      const href = byKey.get(key);
      if (href) {
        e.preventDefault();
        router.push(href);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(timer);
    };
  }, [items, router]);

  useEffect(() => {
    if (open) return;
    // Start fresh next time, after the closing animation has finished.
    const timer = window.setTimeout(() => {
      setQuery("");
      setActive(0);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, commands]);

  const onInputKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (commands.length === 0 ? 0 : (i + 1) % commands.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (commands.length === 0 ? 0 : (i - 1 + commands.length) % commands.length));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(Math.max(0, commands.length - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const chosen = commands[active];
      if (chosen) go(chosen.href);
    }
  };

  let lastGroup = "";
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        showCloseButton={false}
        className="top-[16%] gap-0 overflow-hidden p-0 translate-y-0 sm:max-w-lg"
      >
        <DialogTitle className="sr-only">Search or jump to a page</DialogTitle>
        <DialogDescription className="sr-only">
          Type to search. Use the up and down arrows to choose and Enter to open.
        </DialogDescription>
        <div className="flex items-center gap-2 border-b border-border px-3">
          <Search aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onInputKey}
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={commands[active] ? `${listId}-${active}` : undefined}
            aria-label="Search or jump to a page"
            placeholder="Type a page or a name"
            className="h-12 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground md:text-sm"
          />
        </div>
        <div ref={listRef} id={listId} role="listbox" aria-label="Results" className="h-72 overflow-y-auto overscroll-contain p-2">
          {commands.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">Nothing matches. Try another word.</p>
          ) : (
            commands.map((command, index) => {
              const heading = command.group !== lastGroup ? command.group : null;
              lastGroup = command.group;
              return (
                <div key={command.id} role="presentation">
                  {heading ? (
                    <p className="px-3 pt-2 pb-1 text-xs font-medium text-muted-foreground" role="presentation">
                      {heading}
                    </p>
                  ) : null}
                  <div
                    id={`${listId}-${index}`}
                    data-index={index}
                    role="option"
                    aria-selected={index === active}
                    onMouseMove={() => active !== index && setActive(index)}
                    onClick={() => go(command.href)}
                    className="flex h-10 cursor-pointer items-center gap-3 rounded-md px-3 text-sm transition-colors duration-100 aria-selected:bg-accent aria-selected:text-accent-foreground"
                  >
                    <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                    <span className="flex-1 truncate">{command.label}</span>
                    {command.keys ? (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground" aria-label={`Shortcut: G then ${command.keys.toUpperCase()}`}>
                        <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-sans leading-none">G</kbd>
                        <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-sans leading-none">{command.keys.toUpperCase()}</kbd>
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })
          )}
        </div>
        <div className="flex items-center gap-4 border-t border-border px-3 py-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><CornerDownLeft aria-hidden="true" className="size-3" /> Open</span>
          <span>Up and down to choose</span>
          <span className="ml-auto">Esc to close</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
