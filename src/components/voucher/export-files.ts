"use client";

import { pdf } from "@react-pdf/renderer";
import { toPng } from "html-to-image";
import type { ReactElement } from "react";

/** Saves a rendered print area as a PNG picture and downloads it. */
export async function downloadNodeAsPng(node: HTMLElement, filename: string): Promise<void> {
  const dataUrl = await toPng(node, { pixelRatio: 2, cacheBust: true });
  triggerDownload(dataUrl, filename.endsWith(".png") ? filename : `${filename}.png`);
}

/** Builds a PDF in the browser and downloads it. */
export async function downloadPdfFile(doc: ReactElement, filename: string): Promise<void> {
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
