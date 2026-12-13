"use client";

import { Download, Eye, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function documentUrl(documentId: string, download = false): string {
  return `/documents/${documentId}/file${download ? "?download=1" : ""}`;
}

/** A small picture of the file in a list: the image itself, or a page icon for a PDF. */
export function DocumentThumb({ documentId, mime, label }: { documentId: string; mime: string; label: string }) {
  if (mime.startsWith("image/")) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- served by our own protected route
      <img
        src={documentUrl(documentId)}
        alt=""
        loading="lazy"
        className="size-10 shrink-0 rounded border border-border bg-muted object-cover"
        title={label}
      />
    );
  }
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded border border-border bg-muted text-muted-foreground">
      <FileText className="size-5" aria-hidden="true" />
    </span>
  );
}

/** Preview in a window on the page, and a download button. */
export function DocumentActions({
  documentId,
  mime,
  label,
}: {
  documentId: string;
  mime: string;
  label: string;
}) {
  const isImage = mime.startsWith("image/");
  return (
    <div className="flex shrink-0 items-center gap-1">
      <Dialog>
        <DialogTrigger render={<Button variant="ghost" size="sm" />}>
          <Eye aria-hidden="true" />
          Preview<span className="sr-only"> {label}</span>
        </DialogTrigger>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{label}</DialogTitle>
            <DialogDescription>Only signed-in staff can see this file.</DialogDescription>
          </DialogHeader>
          {isImage ? (
            // eslint-disable-next-line @next/next/no-img-element -- served by our own protected route
            <img
              src={documentUrl(documentId)}
              alt={label}
              className="mx-auto max-h-[70dvh] w-auto max-w-full rounded-md object-contain"
            />
          ) : (
            <iframe title={label} src={documentUrl(documentId)} className="h-[70dvh] w-full rounded-md border border-border" />
          )}
          <div className="flex justify-end">
            <Button render={<a href={documentUrl(documentId, true)} download />} nativeButton={false} variant="outline" size="sm">
              <Download aria-hidden="true" />
              Download
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Button
        render={<a href={documentUrl(documentId, true)} download />}
        nativeButton={false}
        variant="ghost"
        size="sm"
      >
        <Download aria-hidden="true" />
        Download<span className="sr-only"> {label}</span>
      </Button>
    </div>
  );
}

/** Opens a larger view of a photo when the small round picture is clicked. */
export function PhotoPreview({ src, name, children }: { src: string; name: string; children: React.ReactNode }) {
  return (
    <Dialog>
      <DialogTrigger
        render={
          <button
            type="button"
            className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
        }
        aria-label={`View photo of ${name}`}
      >
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{name}</DialogTitle>
          <DialogDescription>Student photo</DialogDescription>
        </DialogHeader>
        {/* eslint-disable-next-line @next/next/no-img-element -- signed storage link */}
        <img src={src} alt={`Photo of ${name}`} className="mx-auto max-h-[70dvh] w-auto max-w-full rounded-md object-contain" />
      </DialogContent>
    </Dialog>
  );
}
