import { beforeEach, describe, expect, it, vi } from "vitest";

const ID = "00000000-0000-4000-8000-000000000951";

const state = vi.hoisted(() => ({
  user: null as null | { role: "owner" | "assistant" | null; isActive: boolean },
  userThrows: false,
  doc: null as null | { storage_path: string; mime_type: string; original_name: string },
  docError: false,
  fileError: false,
}));

vi.mock("@/lib/auth", () => ({
  getCurrentUser: async () => {
    if (state.userThrows) throw new Error("x");
    return state.user;
  },
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: async () => ({ data: state.doc, error: state.docError ? { message: "x" } : null }) }),
      }),
    }),
    storage: {
      from: () => ({
        download: async () =>
          state.fileError ? { data: null, error: { message: "x" } } : { data: new Blob(["%PDF-1.4"]), error: null },
      }),
    },
  }),
}));

import { GET } from "@/app/documents/[id]/file/route";

const call = (id = ID, query = "") =>
  GET(new Request(`http://localhost/documents/${id}/file${query}`), { params: Promise.resolve({ id }) });

beforeEach(() => {
  state.user = { role: "assistant", isActive: true };
  state.userThrows = false;
  state.doc = { storage_path: "s/1.pdf", mime_type: "application/pdf", original_name: "Certificate.pdf" };
  state.docError = false;
  state.fileError = false;
});

describe("the student document route", () => {
  it("refuses an id that is not a uuid", async () => {
    expect((await call("not-an-id")).status).toBe(404);
  });

  it("sends a signed-out visitor away with 401", async () => {
    state.user = null;
    expect((await call()).status).toBe(401);
  });

  it("refuses a person with no role or a switched-off account with 403", async () => {
    state.user = { role: null, isActive: false };
    expect((await call()).status).toBe(403);
    state.user = { role: "assistant", isActive: false };
    expect((await call()).status).toBe(403);
  });

  it("answers 500, not a crash, when the access check itself fails", async () => {
    state.userThrows = true;
    expect((await call()).status).toBe(500);
  });

  it("answers 404 for a document that is not there and 500 when the lookup fails", async () => {
    state.doc = null;
    expect((await call()).status).toBe(404);
    state.docError = true;
    expect((await call()).status).toBe(500);
  });

  it("answers 502 when the stored file cannot be read", async () => {
    state.fileError = true;
    expect((await call()).status).toBe(502);
  });

  it("shows the file in the page by default and saves it with ?download=1", async () => {
    const shown = await call();
    expect(shown.status).toBe(200);
    expect(shown.headers.get("Content-Type")).toBe("application/pdf");
    expect(shown.headers.get("Content-Disposition")).toMatch(/^inline/);
    expect(shown.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(shown.headers.get("Cache-Control")).toBe("private, max-age=60");
    const saved = await call(ID, "?download=1");
    expect(saved.headers.get("Content-Disposition")).toMatch(/^attachment/);
  });

  it("never sends a type it does not recognise as itself", async () => {
    state.doc = { storage_path: "s/1.html", mime_type: "text/html", original_name: "x.html" };
    expect((await call()).headers.get("Content-Type")).toBe("application/octet-stream");
  });
});
