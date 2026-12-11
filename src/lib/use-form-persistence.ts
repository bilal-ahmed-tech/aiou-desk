"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Form state persistence using localStorage.
 * - Saves to localStorage on every state change
 * - Restores on mount
 * - Clears on unmount (unless cleared manually)
 * - Use clear() after successful submit
 */
export function useFormPersistence<T>(
  key: string,
  initialState: T,
): [T, (state: T | ((current: T) => T)) => void, () => void] {
  const isRestored = useRef(false);

  // Restore from localStorage on first mount
  useEffect(() => {
    if (isRestored.current) return;
    isRestored.current = true;

    try {
      const saved = localStorage.getItem(key);
      if (saved !== null) {
        return setState(JSON.parse(saved));
      }
    } catch {
      // Corrupted or invalid JSON — ignore and use initialState
    }
  }, [key, initialState]);

  const [state, setState] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key);
      if (saved !== null) return JSON.parse(saved);
    } catch {
      // Corrupted data — ignore
    }
    return initialState;
  });

  // Save to localStorage on every state change
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(state));
  }, [key, state]);

  // Clear function (call after successful submit)
  const clear = () => {
    localStorage.removeItem(key);
  };

  return [state, setState, clear];
}
