"use client";

/**
 * A tiny toast store. Call `toast.success("Saved")` from any client code; the `Toaster` in the app shell shows it.
 * Success and info go away by themselves. Errors stay until closed, because they need to be read.
 */

export type ToastKind = "success" | "error" | "info";

export interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
  action?: { label: string; onClick: () => void };
}

const MAX_SHOWN = 3;
let items: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export function subscribeToasts(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getToasts(): ToastItem[] {
  return items;
}

export function dismissToast(id: number) {
  items = items.filter((item) => item.id !== id);
  emit();
}

function add(kind: ToastKind, message: string, action?: ToastItem["action"]) {
  // The same message twice in a row is one toast, not a pile.
  if (items.some((item) => item.kind === kind && item.message === message)) return;
  const item: ToastItem = action === undefined ? { id: nextId++, kind, message } : { id: nextId++, kind, message, action };
  items = [...items, item].slice(-MAX_SHOWN);
  emit();
}

export const toast = {
  success: (message: string, action?: ToastItem["action"]) => add("success", message, action),
  error: (message: string, action?: ToastItem["action"]) => add("error", message, action),
  info: (message: string, action?: ToastItem["action"]) => add("info", message, action),
};
