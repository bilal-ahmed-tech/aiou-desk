import { useSyncExternalStore } from "react";

/**
 * "A page change has been asked for and has not arrived yet." Clicks on links, the filter and month
 * pickers and the search box switch it on; arriving at the new address switches it off. The top bar and the
 * dimmed results read it, so every slow filter gives feedback at once.
 */
let pending = false;
const listeners = new Set<() => void>();

function set(next: boolean) {
  if (pending === next) return;
  pending = next;
  for (const listener of listeners) listener();
}

export function startNav(): void {
  set(true);
}

export function endNav(): void {
  set(false);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useNavPending(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => pending,
    () => false,
  );
}
