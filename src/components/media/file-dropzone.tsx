"use client";

import { useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { FileUp, Loader2, Paperclip, X } from "lucide-react";
import { cn } from "cn";

export interface FileDropzoneProps {
  /** Called with the chosen file. The parent owns upload + errors. */
  onSelect: (file: File) => void;
  /** Called when the user clears the selection. */
  onClear?: () => void;
  accept?: string;
  maxBytes?: number;
  /** Label shown inside the zone, e.g. "Drop a photo here". */
  label?: string;
  hint?: string;
  disabled?: boolean;
  /** Show a busy state (e.g. while uploading). */
  busy?: boolean;
  /** Currently chosen file name, if the parent tracks it. */
  fileName?: string | null;
  className?: string;
  id?: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * One upload control for the whole app: click to browse, drag & drop onto it,
 * or paste (Ctrl+V) while it has focus. Shows the chosen file with a clear
 * button and inline size/type errors before the parent ever sees the file.
 */
export function FileDropzone({
  onSelect,
  onClear,
  accept = "image/*,application/pdf",
  maxBytes = 5 * 1024 * 1024,
  label = "Drop a file here, or click to choose",
  hint,
  disabled = false,
  busy = false,
  fileName,
  className,
  id,
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const take = (file: File | null | undefined) => {
    if (!file) return;
    const okType = accept
      .split(",")
      .map((t) => t.trim())
      .some((t) =>
        t.endsWith("/*")
          ? file.type.startsWith(t.slice(0, -1))
          : file.type === t || file.name.toLowerCase().endsWith(t.replace(/^\./, ".")),
      );
    if (!okType) {
      setError("That file type is not supported.");
      return;
    }
    if (file.size > maxBytes) {
      setError(`File is too large — keep it under ${formatBytes(maxBytes)}.`);
      return;
    }
    setError(null);
    onSelect(file);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (!disabled && !busy) take(e.dataTransfer.files[0]);
  };

  const onPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    if (disabled || busy) return;
    const item = Array.from(e.clipboardData.items).find((i) => i.kind === "file");
    const file = item?.getAsFile();
    if (file) {
      e.preventDefault();
      take(file);
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      inputRef.current?.click();
    }
  };

  return (
    <div className={cn("space-y-2", className)}>
      <div
        id={id}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-disabled={disabled || busy}
        onClick={() => !disabled && !busy && inputRef.current?.click()}
        onKeyDown={onKeyDown}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled && !busy) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onPaste={onPaste}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed px-4 py-6 text-center transition-colors",
          "focus-visible:border-brand-500 focus-visible:ring-2 focus-visible:ring-brand-500/40 focus-visible:outline-none",
          dragging
            ? "border-brand-500 bg-brand-50 dark:bg-brand-950/40"
            : "border-neutral-300 bg-neutral-50/60 hover:border-brand-400 hover:bg-brand-50/40 dark:border-neutral-700 dark:bg-neutral-900/40 dark:hover:bg-neutral-800/60",
          (disabled || busy) && "pointer-events-none opacity-60",
        )}
      >
        {busy ? (
          <Loader2 className="size-5 animate-spin text-brand-600" aria-hidden="true" />
        ) : fileName ? (
          <Paperclip className="size-5 text-brand-600" aria-hidden="true" />
        ) : (
          <FileUp className="size-5 text-neutral-500" aria-hidden="true" />
        )}
        <p className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
          {busy ? "Uploading…" : fileName ?? label}
        </p>
        <p className="text-xs text-neutral-500">
          {hint ?? `Click, drop a file, or paste it — up to ${formatBytes(maxBytes)}`}
        </p>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="sr-only"
          tabIndex={-1}
          disabled={disabled || busy}
          onChange={(e) => {
            take(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>

      {fileName ? (
        <div className="flex items-center gap-2 rounded-md border border-neutral-200 bg-card px-3 py-2 text-sm dark:border-neutral-800">
          <Paperclip className="size-3.5 shrink-0 text-neutral-500" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate">{fileName}</span>
          {onClear ? (
            <button
              type="button"
              onClick={onClear}
              aria-label="Remove file"
              className="rounded p-1 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-800 focus-visible:outline-2 focus-visible:outline-brand-500 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="text-xs text-danger-700 dark:text-danger-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}
