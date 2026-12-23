import { beforeEach, describe, expect, it, vi } from "vitest";

const calls: { op: string; arg?: unknown; filters?: unknown[] }[] = [];
let outcome: {
  insert?: { data: unknown; error: unknown };
  update?: { data: unknown[] | null; error: unknown };
  exists?: { data: unknown };
  del?: { error: unknown };
} = {};

function builder() {
  const filters: unknown[] = [];
  const self: Record<string, unknown> = {};
  const chain = (name: string) => (...args: unknown[]) => {
    filters.push([name, ...args]);
    return self;
  };
  let mode = "";
  Object.assign(self, {
    delete: () => {
      mode = "delete";
      return self;
    },
    insert: (row: unknown) => {
      mode = "insert";
      calls.push({ op: "insert", arg: row });
      return self;
    },
    update: (row: unknown) => {
      mode = "update";
      calls.push({ op: "update", arg: row, filters });
      return self;
    },
    select: () => {
      if (mode === "") mode = "exists";
      return self;
    },
    eq: chain("eq"),
    lte: chain("lte"),
    single: async () => outcome.insert ?? { data: null, error: { message: "x" } },
    maybeSingle: async () => outcome.exists ?? { data: null },
    then: (resolve: (v: unknown) => void) => {
      if (mode === "update") return resolve(outcome.update ?? { data: [], error: null });
      return resolve(outcome.del ?? { error: null });
    },
  });
  return self;
}

vi.mock("@/lib/auth", () => ({ requireActiveUser: async () => ({ id: "u1", role: "assistant" }) }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ from: () => builder() }) }));
vi.mock("@/lib/draft-queries", () => ({ loadDraft: async () => null }));

import { deleteDraft, saveDraft } from "@/app/(app)/enrolments/new/draft-actions";

const ID = "123e4567-e89b-42d3-a456-426614174000";
const base = { id: null, version: null, studentId: null, step: 1, data: { fullName: "Ayesha" } };

beforeEach(() => {
  calls.length = 0;
  outcome = {};
});

describe("saving a draft on the server", () => {
  it("creates a draft and returns its id and version", async () => {
    outcome.insert = { data: { id: ID, version: 1, updated_at: "2026-12-15T09:00:00Z" }, error: null };
    const result = await saveDraft(base);
    expect(result).toEqual({ ok: true, id: ID, version: 1, savedAt: "2026-12-15T09:00:00Z" });
    expect(calls.find((c) => c.op === "insert")?.arg).toMatchObject({ title: "Ayesha", step: 1, student_id: null });
  });

  it("strips passwords and files even if the request carries them", async () => {
    outcome.insert = { data: { id: ID, version: 1, updated_at: "t" }, error: null };
    await saveDraft({
      ...base,
      data: { fullName: "A", lmsPassword: "x", cmsPassword: "y", studentPhoto: "p", firstPaymentProof: "q" },
    });
    const sent = JSON.stringify(calls.find((c) => c.op === "insert")?.arg);
    expect(sent).not.toMatch(/lmsPassword|cmsPassword|studentPhoto|firstPaymentProof/);
  });

  it("refuses a draft that is too large, and does not touch the database", async () => {
    const result = await saveDraft({ ...base, data: { notes: "x".repeat(30_000) } });
    expect(result).toMatchObject({ ok: false, reason: "rejected" });
    expect(calls).toHaveLength(0);
  });

  it("refuses requests that are not shaped like a draft", async () => {
    for (const bad of [null, "x", {}, { ...base, step: 9 }, { ...base, id: "nope" }, { ...base, data: "text" }, { ...base, version: 0 }]) {
      expect(await saveDraft(bad)).toMatchObject({ ok: false, reason: "rejected" });
    }
    expect(calls).toHaveLength(0);
  });

  it("refuses an update with no version, so it cannot overwrite blindly", async () => {
    const result = await saveDraft({ ...base, id: ID, version: null });
    expect(result).toMatchObject({ ok: false, reason: "rejected" });
  });

  it("updates only when the version still matches", async () => {
    outcome.update = { data: [{ id: ID, version: 4, updated_at: "t4" }], error: null };
    const result = await saveDraft({ ...base, id: ID, version: 3 });
    expect(result).toEqual({ ok: true, id: ID, version: 4, savedAt: "t4" });
    const update = calls.find((c) => c.op === "update");
    expect(update?.filters).toEqual(expect.arrayContaining([["eq", "id", ID], ["eq", "version", 3]]));
  });

  it("reports a conflict when another copy changed it", async () => {
    outcome.update = { data: [], error: null };
    outcome.exists = { data: { id: ID } };
    expect(await saveDraft({ ...base, id: ID, version: 3 })).toMatchObject({ ok: false, reason: "conflict" });
  });

  it("reports gone when the draft no longer exists", async () => {
    outcome.update = { data: [], error: null };
    outcome.exists = { data: null };
    expect(await saveDraft({ ...base, id: ID, version: 3 })).toMatchObject({ ok: false, reason: "gone" });
  });

  it("shows a rule the person can fix, such as the draft limit, and does not retry it", async () => {
    outcome.insert = { data: null, error: { code: "P0001", message: "You already have 20 drafts. Delete one first." } };
    const result = await saveDraft(base);
    expect(result).toMatchObject({ ok: false, reason: "rejected" });
    expect((result as { message: string }).message).toContain("20 drafts");
  });

  it("retries a network or server failure instead of dropping the typing", async () => {
    outcome.insert = { data: null, error: { message: "fetch failed" } };
    expect(await saveDraft(base)).toMatchObject({ ok: false, reason: "error" });
    outcome.insert = { data: null, error: { code: "XX000", message: "internal" } };
    expect(await saveDraft(base)).toMatchObject({ ok: false, reason: "error" });
  });
});

describe("deleting a draft", () => {
  it("accepts only a real id", async () => {
    expect((await deleteDraft("nope")).ok).toBe(false);
    expect((await deleteDraft(ID)).ok).toBe(true);
  });
});
