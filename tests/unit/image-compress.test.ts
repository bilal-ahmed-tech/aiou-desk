import { describe, expect, it } from "vitest";
import {
  MAX_EDGE,
  formatBytes,
  isCompressible,
  pickSmaller,
  planResize,
  withExtension,
} from "@/lib/image-compress";

describe("planResize", () => {
  it("keeps a small photo exactly as it is and never enlarges", () => {
    expect(planResize(800, 600)).toEqual({ width: 800, height: 600 });
    expect(planResize(MAX_EDGE, 1000)).toEqual({ width: MAX_EDGE, height: 1000 });
  });
  it("scales a landscape phone photo so the long side is 2000", () => {
    expect(planResize(4000, 3000)).toEqual({ width: 2000, height: 1500 });
  });
  it("scales a portrait screenshot by its height", () => {
    expect(planResize(1080, 2400)).toEqual({ width: 900, height: 2000 });
  });
  it("keeps the shape and never reaches zero on an extreme strip", () => {
    const out = planResize(20000, 4);
    expect(out.width).toBe(2000);
    expect(out.height).toBeGreaterThanOrEqual(1);
  });
});

describe("pickSmaller", () => {
  it("uses the shrunk file when it is clearly smaller", () => {
    expect(pickSmaller(4_000_000, 300_000)).toBe("shrunk");
  });
  it("keeps the original when shrinking gains almost nothing", () => {
    expect(pickSmaller(200_000, 195_000)).toBe("original");
  });
  it("keeps the original when the shrunk file is bigger or empty", () => {
    expect(pickSmaller(200_000, 260_000)).toBe("original");
    expect(pickSmaller(200_000, 0)).toBe("original");
  });
});

describe("withExtension", () => {
  it("swaps the ending", () => {
    expect(withExtension("cnic front.jpeg", "webp")).toBe("cnic front.webp");
    expect(withExtension("scan.final.PNG", "webp")).toBe("scan.final.webp");
  });
  it("adds an ending when there is none, and handles a leading dot", () => {
    expect(withExtension("photo", "webp")).toBe("photo.webp");
    expect(withExtension(".hidden", "webp")).toBe(".hidden.webp");
  });
});

describe("isCompressible", () => {
  it("is true only for photos", () => {
    expect(isCompressible({ type: "image/jpeg" })).toBe(true);
    expect(isCompressible({ type: "image/png" })).toBe(true);
    expect(isCompressible({ type: "image/webp" })).toBe(true);
    expect(isCompressible({ type: "application/pdf" })).toBe(false);
    expect(isCompressible({ type: "text/csv" })).toBe(false);
    expect(isCompressible({ type: "image/gif" })).toBe(false);
  });
});

describe("formatBytes", () => {
  it("reads naturally", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2 KB");
    expect(formatBytes(4.2 * 1024 * 1024)).toBe("4.2 MB");
  });
});
