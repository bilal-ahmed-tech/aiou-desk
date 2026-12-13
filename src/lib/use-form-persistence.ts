"use client";

import { useEffect, useState } from "react";

/**
 * Keeps a form's state in localStorage so a refresh or a dropped connection
 * does not lose what was typed.
 * - Starts from `initialState`, so the server page and the first browser
 *   render are identical, then restores the saved copy right after mount.
 * - Saves on every change.
 * - Call clear() after a successful submit.
 */
export function useFormPersistence<T>(
  key: string,
  initialState: T,
  /** Cleans up a saved copy before it is used, for example to drop files that cannot be stored. */
  revive: (saved: T) => T = (saved) => saved,
): [T, (state: T | ((current: T) => T)) => void, () => void] {
  const [state, setState] = useState<T>(initialState);
  const [restored, setRestored] = useState(false);

  // localStorage only exists in the browser, so the saved copy can only be read after mount.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(key);
      if (saved !== null) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setState(revive(JSON.parse(saved) as T));
      }
    } catch {
      // Corrupted data: ignore it and keep the initial state.
    }
    setRestored(true);
  }, [key, revive]);

  // Do not overwrite the saved copy with the empty form before it has been restored.
  useEffect(() => {
    if (!restored) return;
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // Storage full or blocked: the form still works, it just is not saved.
    }
  }, [key, state, restored]);

  const clear = () => {
    try {
      localStorage.removeItem(key);
    } catch {
      // Nothing to clear.
    }
  };

  return [state, setState, clear];
}
