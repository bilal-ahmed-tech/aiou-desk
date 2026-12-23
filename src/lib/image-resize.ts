/**
 * Client-side image shrinking for uploads. Phone photos are often several
 * megabytes and thousands of pixels wide; the buckets allow 5 MB, so big
 * images are re-encoded before upload. PDFs and small images pass through.
 *
 * Everything here runs in the browser only (canvas / createImageBitmap). The
 * functions without DOM access are pure so they can be unit-tested.
 */

/** Images longer than this on the long side are scaled down. */
export const RESIZE_MAX_EDGE = 2000;
/** Images bigger than this are re-encoded even when their size is fine. */
export const RESIZE_SIZE_TRIGGER = 1.5 * 1024 * 1024;

export function isImageMime(mime: string | null | undefined): boolean {
  return typeof mime === "string" && mime.startsWith("image/");
}

/**
 * Should this image be re-encoded before upload? True when the long side is
 * over the limit or the file is big enough that re-encoding will shrink it.
 */
export function needsImageResize(options: {
  mime: string | null | undefined;
  sizeBytes: number;
  width: number;
  height: number;
  maxEdge?: number;
}): boolean {
  if (!isImageMime(options.mime)) return false;
  const maxEdge = options.maxEdge ?? RESIZE_MAX_EDGE;
  return Math.max(options.width, options.height) > maxEdge || options.sizeBytes > RESIZE_SIZE_TRIGGER;
}

/**
 * The size to draw the image at: the long side becomes maxEdge, the short side
 * keeps its proportion. Never upscales — an image already within the limit
 * keeps its own size (it may still be re-encoded to cut bytes).
 */
export function targetDimensions(
  width: number,
  height: number,
  maxEdge: number = RESIZE_MAX_EDGE,
): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= maxEdge || longest <= 0) return { width, height };
  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), type, quality));
}

/**
 * Returns a smaller File for images that need it, or the original File when
 * there is nothing to do or anything goes wrong (the server still checks the
 * real type and the 5 MB limit, so a failed resize never blocks the upload).
 */
export async function resizeImageForUpload(file: File): Promise<File> {
  if (!isImageMime(file.type)) return file;
  try {
    const bitmap = await createImageBitmap(file);
    try {
      const mustResize =
        Math.max(bitmap.width, bitmap.height) > RESIZE_MAX_EDGE || file.size > RESIZE_SIZE_TRIGGER;
      if (!mustResize) return file;

      const { width, height } = targetDimensions(bitmap.width, bitmap.height);
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (context === null) return file;
      context.drawImage(bitmap, 0, 0, width, height);

      // WebP keeps transparency and shrinks well; a browser without WebP
      // encoding gets a PNG back, so fall back to JPEG in that case.
      let blob = await canvasToBlob(canvas, "image/webp", 0.85);
      if (blob === null || blob.type === "image/png") {
        blob = await canvasToBlob(canvas, "image/jpeg", 0.85);
      }
      if (blob === null) return file;

      const type = blob.type === "image/webp" ? "image/webp" : "image/jpeg";
      const extension = type === "image/webp" ? "webp" : "jpg";
      const name = `${file.name.replace(/\.[a-z0-9]+$/i, "") || "image"}.${extension}`;
      return new File([blob], name, { type });
    } finally {
      bitmap.close();
    }
  } catch {
    return file;
  }
}
