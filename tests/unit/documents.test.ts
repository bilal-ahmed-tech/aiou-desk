import { describe, expect, it } from "vitest";
import { cleanFileName, contentDisposition, formatBytes, sniffMime } from "@/lib/documents";

const bytes = (...b: number[]) => new Uint8Array([...b, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);

describe("sniffMime", () => {
  it("recognises the four allowed types by content", () => {
    expect(sniffMime(bytes(0xff, 0xd8, 0xff))).toBe("image/jpeg");
    expect(sniffMime(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("image/png");
    expect(sniffMime(bytes(0x25, 0x50, 0x44, 0x46, 0x2d))).toBe("application/pdf");
    expect(sniffMime(new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]))).toBe("image/webp");
  });
  it("refuses anything else, even if it claims to be an image", () => {
    expect(sniffMime(new TextEncoder().encode("<script>alert(1)</script>"))).toBeNull();
    expect(sniffMime(bytes(0x4d, 0x5a))).toBeNull(); // a Windows program
    expect(sniffMime(new Uint8Array())).toBeNull();
  });
});

describe("cleanFileName", () => {
  it("drops folders and control characters", () => {
    expect(cleanFileName("..\\..\\etc/passwd")).toBe("passwd");
    expect(cleanFileName("cnic\u0000.png")).toBe("cnic.png");
  });
  it("shortens very long names", () => expect(cleanFileName("a".repeat(300)).length).toBe(120));
});

describe("formatBytes", () => {
  it("uses KB and MB", () => {
    expect(formatBytes(500)).toBe("1 KB");
    expect(formatBytes(2048)).toBe("2 KB");
    expect(formatBytes(1.5 * 1024 * 1024)).toBe("1.5 MB");
  });
});

describe("contentDisposition", () => {
  it("shows a file in place or saves it, with its name", () => {
    expect(contentDisposition("cnic.jpg", false)).toBe(`inline; filename="cnic.jpg"; filename*=UTF-8''cnic.jpg`);
    expect(contentDisposition("cnic.jpg", true).startsWith("attachment;")).toBe(true);
  });

  it("keeps odd names safe and never empty", () => {
    expect(contentDisposition('a"b.pdf', true)).toContain('filename="a_b.pdf"');
    expect(contentDisposition("C:\\files\\c.pdf", true)).toContain('filename="c.pdf"');
    expect(contentDisposition("نتیجہ.pdf", true)).toContain("filename*=UTF-8''%D9%86");
    expect(contentDisposition(null, false)).toContain('filename="document"');
    expect(contentDisposition("../../etc/passwd", false)).toContain('filename="passwd"');
  });
});
