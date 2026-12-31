import { beforeEach, describe, expect, it } from "vitest";
import { dismissToast, getToasts, toast } from "@/lib/toast";

beforeEach(() => {
  for (const item of [...getToasts()]) dismissToast(item.id);
});

describe("toast store", () => {
  it("adds messages in order", () => {
    toast.success("Saved.");
    toast.info("Heads up.");
    expect(getToasts().map((t) => t.message)).toEqual(["Saved.", "Heads up."]);
  });

  it("shows the same message once", () => {
    toast.success("Saved.");
    toast.success("Saved.");
    expect(getToasts()).toHaveLength(1);
  });

  it("keeps at most three, dropping the oldest", () => {
    for (const m of ["a", "b", "c", "d"]) toast.info(m);
    expect(getToasts().map((t) => t.message)).toEqual(["b", "c", "d"]);
  });

  it("dismisses one by id", () => {
    toast.success("One.");
    toast.error("Two.");
    const first = getToasts()[0];
    expect(first).toBeDefined();
    if (first) dismissToast(first.id);
    expect(getToasts().map((t) => t.message)).toEqual(["Two."]);
  });

  it("keeps an action on the message", () => {
    toast.success("Removed.", { label: "Undo", onClick: () => undefined });
    expect(getToasts()[0]?.action?.label).toBe("Undo");
  });
});
