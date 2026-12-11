"use client";

/** Marks a print that is not the first copy of its kind. */
export function DuplicateBadge() {
  return (
    <p className="rounded border border-neutral-900 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide">
      Duplicate copy
    </p>
  );
}
