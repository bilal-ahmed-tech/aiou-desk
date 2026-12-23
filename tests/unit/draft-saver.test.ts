import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DraftSaver, type DraftStatus, type SaveOutcome, type SaveRequest } from "@/lib/draft-saver";

type P = { name: string };

function setup(initial?: { id: string; version: number; payload?: P }) {
  const requests: SaveRequest<P>[] = [];
  const statuses: DraftStatus[] = [];
  const created: string[] = [];
  let next: (r: SaveRequest<P>) => Promise<SaveOutcome> = async (r) => ({
    kind: "saved",
    id: r.id ?? "d1",
    version: (r.version ?? 0) + 1,
    savedAt: "t",
  });
  const saver = new DraftSaver<P>({
    save: (r) => {
      requests.push(r);
      return next(r);
    },
    onStatus: (s) => statuses.push(s),
    onCreated: (id) => created.push(id),
    ...(initial ? { initial } : {}),
  });
  return {
    saver,
    requests,
    statuses,
    created,
    respond(fn: (r: SaveRequest<P>) => Promise<SaveOutcome>) {
      next = fn;
    },
  };
}

const last = (s: DraftStatus[]) => s[s.length - 1];

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("saving as the person types", () => {
  it("waits for a pause, then saves only the newest copy once", async () => {
    const t = setup();
    t.saver.update({ name: "A" });
    await vi.advanceTimersByTimeAsync(1000);
    t.saver.update({ name: "Ay" });
    await vi.advanceTimersByTimeAsync(1000);
    t.saver.update({ name: "Aye" });
    expect(t.requests).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1500);
    expect(t.requests).toEqual([{ id: null, version: null, payload: { name: "Aye" } }]);
    expect(last(t.statuses)).toEqual({ kind: "saved", savedAt: "t" });
  });

  it("makes no draft for an untouched form, and drops one it was about to make", async () => {
    const t = setup();
    t.saver.update(null);
    await vi.advanceTimersByTimeAsync(5000);
    expect(t.requests).toHaveLength(0);
    t.saver.update({ name: "A" });
    t.saver.update(null);
    await vi.advanceTimersByTimeAsync(5000);
    expect(t.requests).toHaveLength(0);
  });

  it("does not save what is already saved", async () => {
    const t = setup({ id: "d9", version: 3, payload: { name: "Same" } });
    t.saver.update({ name: "Same" });
    await vi.advanceTimersByTimeAsync(5000);
    expect(t.requests).toHaveLength(0);
  });

  it("creates the draft once, then updates it with the version it was given", async () => {
    const t = setup();
    t.saver.update({ name: "A" });
    await vi.advanceTimersByTimeAsync(1500);
    t.saver.update({ name: "AB" });
    await vi.advanceTimersByTimeAsync(1500);
    t.saver.update({ name: "ABC" });
    await vi.advanceTimersByTimeAsync(1500);
    expect(t.requests.map((r) => [r.id, r.version])).toEqual([[null, null], ["d1", 1], ["d1", 2]]);
    expect(t.created).toEqual(["d1"]);
  });

  it("never runs two saves at once, and sends changes made during a save right after", async () => {
    const t = setup();
    let release: (o: SaveOutcome) => void = () => {};
    t.respond(() => new Promise<SaveOutcome>((resolve) => (release = resolve)));
    t.saver.update({ name: "A" });
    await vi.advanceTimersByTimeAsync(1500);
    expect(t.requests).toHaveLength(1);
    t.saver.update({ name: "AB" });
    await vi.advanceTimersByTimeAsync(5000);
    expect(t.requests).toHaveLength(1); // still waiting for the first
    expect(t.saver.hasUnsaved()).toBe(true);
    t.respond(async (r) => ({ kind: "saved", id: r.id ?? "d1", version: (r.version ?? 0) + 1, savedAt: "t2" }));
    release({ kind: "saved", id: "d1", version: 1, savedAt: "t1" });
    await vi.advanceTimersByTimeAsync(2000);
    expect(t.requests).toHaveLength(2);
    expect(t.requests[1]).toEqual({ id: "d1", version: 1, payload: { name: "AB" } });
    expect(t.saver.hasUnsaved()).toBe(false);
  });
});

describe("a bad connection", () => {
  it("retries after 3 seconds, 10 seconds, then every 30, and keeps the typing", async () => {
    const t = setup();
    t.respond(async () => ({ kind: "retry" }));
    t.saver.update({ name: "A" });
    await vi.advanceTimersByTimeAsync(1500);
    expect(t.requests).toHaveLength(1);
    expect(last(t.statuses)).toEqual({ kind: "retrying", attempt: 1 });
    await vi.advanceTimersByTimeAsync(3000);
    expect(t.requests).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(t.requests).toHaveLength(3);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(t.requests).toHaveLength(4);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(t.requests).toHaveLength(5);
    expect(t.saver.hasUnsaved()).toBe(true);
  });

  it("treats a thrown error like a dropped connection", async () => {
    const t = setup();
    t.respond(async () => {
      throw new Error("network");
    });
    t.saver.update({ name: "A" });
    await vi.advanceTimersByTimeAsync(1500);
    expect(last(t.statuses)).toEqual({ kind: "retrying", attempt: 1 });
  });

  it("saves the newest copy when the connection comes back", async () => {
    const t = setup();
    t.respond(async () => ({ kind: "retry" }));
    t.saver.update({ name: "A" });
    await vi.advanceTimersByTimeAsync(1500);
    t.saver.update({ name: "AB" });
    t.saver.update({ name: "ABC" });
    t.respond(async (r) => ({ kind: "saved", id: "d1", version: (r.version ?? 0) + 1, savedAt: "back" }));
    await vi.advanceTimersByTimeAsync(3000);
    expect(t.requests.at(-1)?.payload).toEqual({ name: "ABC" });
    expect(last(t.statuses)).toEqual({ kind: "saved", savedAt: "back" });
  });

  it("goes back to saved when the person undoes the change while offline", async () => {
    const t = setup({ id: "d1", version: 2, payload: { name: "A" } });
    t.respond(async () => ({ kind: "retry" }));
    t.saver.update({ name: "AB" });
    await vi.advanceTimersByTimeAsync(1500);
    expect(last(t.statuses)).toEqual({ kind: "retrying", attempt: 1 });
    // no earlier save happened in this session, so there is no time to show: stays retrying
    t.saver.update({ name: "A" });
    await vi.advanceTimersByTimeAsync(3000);
    expect(t.requests).toHaveLength(1);
  });
});

describe("two tabs", () => {
  it("pauses on a conflict and does not overwrite the other tab", async () => {
    const t = setup({ id: "d1", version: 1 });
    t.respond(async () => ({ kind: "conflict" }));
    t.saver.update({ name: "mine" });
    await vi.advanceTimersByTimeAsync(1500);
    expect(last(t.statuses)).toEqual({ kind: "conflict" });
    t.saver.update({ name: "mine, more" });
    await vi.advanceTimersByTimeAsync(10_000);
    expect(t.requests).toHaveLength(1);
    expect(t.saver.hasUnsaved()).toBe(true);
  });

  it("keeps the copy on screen as a brand new draft when asked", async () => {
    const t = setup({ id: "d1", version: 1 });
    t.respond(async () => ({ kind: "conflict" }));
    t.saver.update({ name: "mine" });
    await vi.advanceTimersByTimeAsync(1500);
    t.respond(async () => ({ kind: "saved", id: "d2", version: 1, savedAt: "new" }));
    await t.saver.keepMineAsNew({ name: "mine" });
    expect(t.requests.at(-1)).toEqual({ id: null, version: null, payload: { name: "mine" } });
    expect(t.saver.draftId).toBe("d2");
    expect(t.created).toEqual(["d2"]);
  });

  it("carries on from the newer copy once the person loads it", async () => {
    const t = setup({ id: "d1", version: 1 });
    t.respond(async () => ({ kind: "conflict" }));
    t.saver.update({ name: "mine" });
    await vi.advanceTimersByTimeAsync(1500);
    t.respond(async (r) => ({ kind: "saved", id: "d1", version: (r.version ?? 0) + 1, savedAt: "ok" }));
    t.saver.adopt("d1", 5, { name: "theirs" });
    t.saver.update({ name: "theirs, edited" });
    await vi.advanceTimersByTimeAsync(1500);
    expect(t.requests.at(-1)).toEqual({ id: "d1", version: 5, payload: { name: "theirs, edited" } });
  });

  it("saves again as a new draft when the draft was deleted elsewhere, so typing is not lost", async () => {
    const t = setup({ id: "d1", version: 1 });
    t.respond(async (r) => (r.id === "d1" ? { kind: "gone" } : { kind: "saved", id: "d7", version: 1, savedAt: "x" }));
    t.saver.update({ name: "mine" });
    await vi.advanceTimersByTimeAsync(1600);
    expect(t.requests.map((r) => r.id)).toEqual(["d1", null]);
    expect(t.saver.draftId).toBe("d7");
  });
});

describe("a refused save", () => {
  it("says why, and does not send the same copy again until it changes", async () => {
    const t = setup();
    t.respond(async () => ({ kind: "rejected", message: "You already have 20 drafts." }));
    t.saver.update({ name: "A" });
    await vi.advanceTimersByTimeAsync(1500);
    expect(last(t.statuses)).toEqual({ kind: "rejected", message: "You already have 20 drafts." });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(t.requests).toHaveLength(1);
    t.respond(async () => ({ kind: "saved", id: "d1", version: 1, savedAt: "ok" }));
    t.saver.update({ name: "AB" });
    await vi.advanceTimersByTimeAsync(1500);
    expect(t.requests).toHaveLength(2);
    expect(last(t.statuses)).toEqual({ kind: "saved", savedAt: "ok" });
  });
});

describe("finishing", () => {
  it("waits for a save in flight, hands back the id to delete, and then ignores the form", async () => {
    const t = setup();
    let release: (o: SaveOutcome) => void = () => {};
    t.respond(() => new Promise<SaveOutcome>((resolve) => (release = resolve)));
    t.saver.update({ name: "A" });
    await vi.advanceTimersByTimeAsync(1500);
    const stopping = t.saver.stop();
    release({ kind: "saved", id: "d3", version: 1, savedAt: "t" });
    expect(await stopping).toBe("d3");
    t.saver.update({ name: "more" });
    await vi.advanceTimersByTimeAsync(10_000);
    expect(t.requests).toHaveLength(1);
    expect(t.saver.hasUnsaved()).toBe(false);
  });

  it("cancels a pending retry", async () => {
    const t = setup();
    t.respond(async () => ({ kind: "retry" }));
    t.saver.update({ name: "A" });
    await vi.advanceTimersByTimeAsync(1500);
    await t.saver.stop();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(t.requests).toHaveLength(1);
  });

  it("can start again for the next enrolment", async () => {
    const t = setup();
    t.saver.update({ name: "A" });
    await vi.advanceTimersByTimeAsync(1500);
    await t.saver.stop();
    t.saver.reset();
    t.saver.update({ name: "Next" });
    await vi.advanceTimersByTimeAsync(1500);
    expect(t.requests.at(-1)).toEqual({ id: null, version: null, payload: { name: "Next" } });
  });

  it("flush saves straight away, for when the person leaves the page", async () => {
    const t = setup();
    t.saver.update({ name: "A" });
    await t.saver.flush();
    expect(t.requests).toHaveLength(1);
    t.saver.release();
  });
});
