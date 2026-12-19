/**
 * Shrinks photos in the browser before they are uploaded, so storage fills up slowly.
 *
 * A phone photo of a CNIC is 3 to 5 MB. Scaled so its longest side is at most 2000 pixels and saved
 * as WebP it is usually 200 to 450 KB and still sharp enough to read every word. PDFs and files that
 * are not photos are never touched. The shrunk file replaces the original: the original never leaves
 * the person's device.
 *
 * The pure helpers at the top have no browser parts, so they are unit tested.
 */

/** The longest side a stored photo may have, in pixels. Enough to read small print on a CNIC or a screenshot. */
export const MAX_EDGE = 2000;
/** WebP quality from 0 to 1. At 0.8 text stays clean and photos look the same to the eye. */
export const QUALITY = 0.8;
/** Photos smaller than this are already small, so shrinking them gains nothing. */
export const SKIP_UNDER_BYTES = 150 * 1024;
/** The biggest photo we will try to open. Bigger ones could freeze a phone. */
export const MAX_INPUT_BYTES = 25 * 1024 * 1024;

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function isCompressible(file: Pick<File, "type">): boolean {
  return PHOTO_TYPES.includes(file.type);
}

/** The size to draw at: the same shape, longest side no more than `maxEdge`, never enlarged. */
export function planResize(width: number, height: number, maxEdge = MAX_EDGE): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= maxEdge) return { width, height };
  const scale = maxEdge / longest;
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** Use the shrunk file only when it is clearly smaller. Otherwise keep the original untouched. */
export function pickSmaller(originalBytes: number, shrunkBytes: number): "shrunk" | "original" {
  return shrunkBytes > 0 && shrunkBytes <= originalBytes * 0.95 ? "shrunk" : "original";
}

/** "scan.jpeg" becomes "scan.webp". A name with no dot just gets the new ending. */
export function withExtension(name: string, extension: string): string {
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  return `${base}.${extension}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export interface CompressResult {
  file: File;
  originalBytes: number;
  finalBytes: number;
  /** False when the file went through untouched (not a photo, already small, or no gain). */
  changed: boolean;
}

const EXTENSION: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg" };

async function draw(file: File): Promise<{ canvas: HTMLCanvasElement; width: number; height: number }> {
  // "from-image" applies the camera's rotation, so a phone photo does not come out sideways.
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const { width, height } = planResize(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (context === null) throw new Error("no canvas");
    // A transparent PNG would turn black as a JPEG, so paint white underneath first.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, width, height);
    return { canvas, width, height };
  } finally {
    bitmap.close();
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, QUALITY));
}

/**
 * Returns the smaller file, or the original when shrinking is not possible or does not help.
 * It never throws: if anything goes wrong the original is returned and the server still checks it.
 */
export async function compressImage(file: File): Promise<CompressResult> {
  const untouched: CompressResult = { file, originalBytes: file.size, finalBytes: file.size, changed: false };
  if (!isCompressible(file) || file.size < SKIP_UNDER_BYTES || typeof createImageBitmap !== "function") {
    return untouched;
  }
  try {
    const { canvas } = await draw(file);
    // Ask for WebP first. A browser that cannot make WebP silently gives a PNG, so check what came back.
    let blob = await toBlob(canvas, "image/webp");
    if (blob === null || !(blob.type in EXTENSION)) blob = await toBlob(canvas, "image/jpeg");
    const extension = blob === null ? undefined : EXTENSION[blob.type];
    if (blob === null || extension === undefined) return untouched;
    if (pickSmaller(file.size, blob.size) === "original") return untouched;
    const shrunk = new File([blob], withExtension(file.name, extension), {
      type: blob.type,
      lastModified: file.lastModified,
    });
    return { file: shrunk, originalBytes: file.size, finalBytes: shrunk.size, changed: true };
  } catch {
    return untouched;
  }
}
