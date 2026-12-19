"use client";

import { useEffect, useId, useMemo, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { FileText, FileUp, Loader2, Paperclip, X } from "lucide-react";
import { compressImage, formatBytes, isCompressible, MAX_INPUT_BYTES } from "@/lib/image-compress";
import { cn } from "@/lib/utils";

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

/**
 * Which dropzone receives a pasted file. The one the person last pointed at or focused wins;
 * if they have touched none, the newest one on the page (a dialog that just opened) wins.
 * A zone behind an open dialog never takes a paste.
 */
const mounted: string[] = [];
let lastTouched: string | null = null;

function activeZone(): string | null {
  if (lastTouched !== null && mounted.includes(lastTouched)) return lastTouched;
  return mounted[mounted.length - 1] ?? null;
}

/**
 * One upload control for the whole app: click to browse, drag and drop onto it, or paste a
 * copied file or screenshot (Ctrl+V) anywhere on the page. It shows a preview of the chosen
 * file, a clear button, and size and type errors before the parent ever sees the file.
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
  const zoneRef = useRef<HTMLDivElement>(null);
  const zoneId = useId();
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chosen, setChosen] = useState<File | null>(null);
  const [shrinking, setShrinking] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);

  // The preview follows what the parent says is chosen, so clearing from outside clears it here.
  const shown = fileName ? chosen : null;
  const previewUrl = useMemo(
    () => (shown !== null && shown.type.startsWith("image/") ? URL.createObjectURL(shown) : null),
    [shown],
  );
  useEffect(() => {
    if (previewUrl === null) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const take = async (file: File | null | undefined) => {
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
    setSaving(null);
    let final = file;
    if (isCompressible(file)) {
      // Photos are shrunk first, so a big phone photo is welcome as long as the shrunk copy fits.
      if (file.size > MAX_INPUT_BYTES) {
        setError(`That photo is too large. Keep it under ${formatBytes(MAX_INPUT_BYTES)}.`);
        return;
      }
      setError(null);
      setShrinking(true);
      const result = await compressImage(file);
      setShrinking(false);
      final = result.file;
      if (result.changed) setSaving(`Photo made smaller: ${formatBytes(result.originalBytes)} to ${formatBytes(result.finalBytes)}.`);
    }
    if (final.size > maxBytes) {
      setError(`File is too large. Keep it under ${formatBytes(maxBytes)}.`);
      setSaving(null);
      return;
    }
    setError(null);
    setChosen(final);
    onSelect(final);
  };

  // The paste listener is set up once, so it reads the latest values through refs.
  const takeRef = useRef(take);
  const blockedRef = useRef(false);
  useEffect(() => {
    takeRef.current = take;
    blockedRef.current = disabled || busy || shrinking;
  });

  useEffect(() => {
    mounted.push(zoneId);
    const onDocumentPaste = (event: ClipboardEvent) => {
      if (blockedRef.current || activeZone() !== zoneId) return;
      const zone = zoneRef.current;
      if (zone === null) return;
      // With a dialog open, only a zone inside it may take the paste.
      const dialog = document.querySelector('[role="dialog"]');
      if (dialog !== null && !dialog.contains(zone)) return;
      const file = Array.from(event.clipboardData?.items ?? [])
        .find((item) => item.kind === "file")
        ?.getAsFile();
      if (!file) return; // Plain text pastes into boxes as usual.
      event.preventDefault();
      void takeRef.current(file);
    };
    document.addEventListener("paste", onDocumentPaste);
    return () => {
      document.removeEventListener("paste", onDocumentPaste);
      const at = mounted.indexOf(zoneId);
      if (at !== -1) mounted.splice(at, 1);
      if (lastTouched === zoneId) lastTouched = null;
    };
  }, [zoneId]);

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (!disabled && !busy && !shrinking) void take(e.dataTransfer.files[0]);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      inputRef.current?.click();
    }
  };

  // The name a screen reader announces has to contain the words people can see in the box.
  const title = shrinking ? "Making the photo smaller…" : busy ? "Uploading…" : (fileName ?? label);
  const hintText = hint ?? `Click, drop a file, or paste it with Ctrl+V. Up to ${formatBytes(maxBytes)}.`;

  return (
    <div className={cn("space-y-2", className)}>
      <div
        ref={zoneRef}
        id={id}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={`${title}. ${hintText}`}
        aria-disabled={disabled || busy || shrinking}
        onClick={() => !disabled && !busy && !shrinking && inputRef.current?.click()}
        onKeyDown={onKeyDown}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled && !busy && !shrinking) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onPointerEnter={() => { lastTouched = zoneId; }}
        onFocus={() => { lastTouched = zoneId; }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed px-4 py-6 text-center transition-colors",
          "focus-visible:border-brand-500 focus-visible:ring-2 focus-visible:ring-brand-500/40 focus-visible:outline-none",
          dragging
            ? "border-brand-500 bg-accent"
            : "border-input bg-muted/40 hover:border-brand-400 hover:bg-accent",
          (disabled || busy || shrinking) && "pointer-events-none opacity-60",
        )}
      >
        {busy || shrinking ? (
          <Loader2 className="size-5 animate-spin text-brand-600" aria-hidden="true" />
        ) : fileName ? (
          <Paperclip className="size-5 text-brand-600" aria-hidden="true" />
        ) : (
          <FileUp className="size-5 text-muted-foreground" aria-hidden="true" />
        )}
        <p className="text-sm font-medium text-neutral-800 dark:text-neutral-200">{title}</p>
        <p className="text-xs text-muted-foreground">{hintText}</p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
        disabled={disabled || busy || shrinking}
        onChange={(e) => {
          void take(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {fileName ? (
        <div className="flex items-center gap-3 rounded-md border border-neutral-200 bg-card p-2 text-sm dark:border-neutral-800">
          {previewUrl !== null ? (
            // eslint-disable-next-line @next/next/no-img-element -- a local preview of a file not uploaded yet
            <img src={previewUrl} alt={`Preview of ${fileName}`} className="size-14 shrink-0 rounded object-cover" />
          ) : shown?.type === "application/pdf" ? (
            <span className="flex size-14 shrink-0 items-center justify-center rounded bg-neutral-100 text-muted-foreground dark:bg-neutral-800">
              <FileText className="size-6" aria-hidden="true" />
            </span>
          ) : (
            <Paperclip className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          )}
          <span className="min-w-0 flex-1">
            <span className="block truncate">{fileName}</span>
            {shown !== null ? <span className="block text-xs text-muted-foreground">{formatBytes(shown.size)}</span> : null}
          </span>
          {onClear ? (
            <button
              type="button"
              onClick={() => {
                setChosen(null);
                setSaving(null);
                onClear();
              }}
              aria-label="Remove file"
              className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-neutral-100 hover:text-neutral-800 focus-visible:outline-2 focus-visible:outline-brand-500 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}

      {saving !== null && error === null ? (
        <p role="status" className="text-xs text-success-700 dark:text-success-300">
          {saving}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-xs text-danger-700 dark:text-danger-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}
