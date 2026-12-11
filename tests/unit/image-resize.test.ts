import { describe, expect, it } from "vitest";
import {
  isImageMime,
  needsImageResize,
  RESIZE_MAX_EDGE,
  RESIZE_SIZE_TRIGGER,
  targetDimensions,
} from "@/lib/image-resize";

describe("isImageMime", () => {
  it("accepts images and refuses everything else", () => {
    expect(isImageMime("image/jpeg")).toBe(true);
    expect(isImageMime("image/png")).toBe(true);
    expect(isImageMime("application/pdf")).toBe(false);
    expect(isImageMime("")).toBe(false);
    expect(isImageMime(null)).toBe(false);
    expect(isImageMime(undefined)).toBe(false);
  });
});

describe("needsImageResize", () => {
  const base = { mime: "image/jpeg", sizeBytes: 100_000, width: 1200, height: 900 };

  it("leaves a small image alone", () => {
    expect(needsImageResize(base)).toBe(false);
  });

  it("resizes when the long side is over the limit", () => {
    expect(needsImageResize({ ...base, width: 4000, height: 3000 })).toBe(true);
    expect(needsImageResize({ ...base, width: 800, height: 2100 })).toBe(true);
  });

  it("resizes a big file even when its size is fine", () => {
    expect(needsImageResize({ ...base, sizeBytes: RESIZE_SIZE_TRIGGER + 1 })).toBe(true);
  });

  it("never resizes a PDF, whatever its size", () => {
    expect(
      needsImageResize({ ...base, mime: "application/pdf", sizeBytes: 9 * 1024 * 1024, width: 9000, height: 9000 }),
    ).toBe(false);
  });

  it("honours a custom edge", () => {
    expect(needsImageResize({ ...base, width: 1500, height: 1000, maxEdge: 1000 })).toBe(true);
    expect(needsImageResize({ ...base, width: 1500, height: 1000, maxEdge: 2000 })).toBe(false);
  });
});

describe("targetDimensions", () => {
  it("keeps the shape and caps the long side", () => {
    expect(targetDimensions(4000, 3000)).toEqual({ width: RESIZE_MAX_EDGE, height: 1500 });
    expect(targetDimensions(3000, 4000)).toEqual({ width: 1500, height: RESIZE_MAX_EDGE });
  });

  it("never upscales", () => {
    expect(targetDimensions(800, 600)).toEqual({ width: 800, height: 600 });
    expect(targetDimensions(2000, 2000)).toEqual({ width: 2000, height: 2000 });
  });

  it("rounds to whole pixels and never gives zero", () => {
    const result = targetDimensions(1, 5000);
    expect(result.width).toBe(1);
    expect(result.height).toBe(RESIZE_MAX_EDGE);
  });
});
