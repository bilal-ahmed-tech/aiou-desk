"use client";

import type { ReactElement } from "react";

/** Saves a rendered print area as a PNG picture and downloads it. */
export async function downloadNodeAsPng(node: HTMLElement, filename: string): Promise<void> {
  const { toPng } = await import("html-to-image");
  const dataUrl = await toPng(node, { pixelRatio: 2, cacheBust: true });
  triggerDownload(dataUrl, filename.endsWith(".png") ? filename : `${filename}.png`);
}

/**
 * Puts a rendered print area on the clipboard as a picture, ready to paste into WhatsApp or a chat.
 * Throws when the browser cannot copy pictures, so the caller can point to "Save as image" instead.
 */
export async function copyNodeAsImage(node: HTMLElement): Promise<void> {
  // Older browsers, and pages not served over HTTPS, have no picture clipboard.
  const clipboard = (navigator as { clipboard?: Clipboard }).clipboard;
  if (typeof ClipboardItem === "undefined" || clipboard === undefined) {
    throw new Error("clipboard-images-unsupported");
  }
  const { toBlob } = await import("html-to-image");
  // The blob is handed over as a promise so Safari keeps the click's permission while the picture renders.
  const blob = toBlob(node, { pixelRatio: 2, cacheBust: true }).then((b) => {
    if (b === null) throw new Error("no-image");
    return b;
  });
  await clipboard.write([new ClipboardItem({ "image/png": blob })]);
}

/**
 * Builds a PDF in the browser and downloads it. The PDF library and the
 * document layout load only now, so pages that merely show a voucher stay light.
 */
export async function downloadPdfFile(makeDoc: () => Promise<ReactElement>, filename: string): Promise<void> {
  const [{ pdf }, doc] = await Promise.all([import("@react-pdf/renderer"), makeDoc()]);
  const instance = pdf();
  instance.updateContainer(doc);
  const blob = await instance.toBlob();
  const url = URL.createObjectURL(blob);
  triggerDownload(url, filename.endsWith(".pdf") ? filename : `${filename}.pdf`);
  // Give the browser a moment to start the download before the link is gone.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function triggerDownload(href: string, filename: string): void {
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}
