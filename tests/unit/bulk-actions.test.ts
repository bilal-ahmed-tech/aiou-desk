import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
let role: "owner" | "assistant" = "owner";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireActiveUser: async () => ({ id: "u1", role }) }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc }) }));

import { markManyChecked } from "@/app/(app)/admissions/bulk-actions";

const A = "7b0f6a52-3c1e-4a7e-9d54-0d6a8b1f2c33";
const B = "8c1f7b63-4d2f-4b8f-8e65-1e7b9c2f3d44";

beforeEach(() => {
  rpc.mockReset();
  role = "owner";
});

describe("markManyChecked", () => {
  it("counts done and skipped, and never counts the same admission twice", async () => {
    rpc.mockResolvedValueOnce({ data: {}, error: null }).mockResolvedValueOnce({ data: null, error: { code: "P0001", message: "not waiting" } });
    const r = await markManyChecked({ admissionIds: [A, B, A] });
    expect(r).toEqual({ ok: true, data: { done: 1, skipped: 1 } });
    expect(rpc).toHaveBeenCalledTimes(2);
  });

  it("stops on a real error", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { code: "XX000", message: "boom" } });
    expect((await markManyChecked({ admissionIds: [A, B] })).ok).toBe(false);
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it("is for the owner only and refuses empty or too long lists", async () => {
    role = "assistant";
    expect((await markManyChecked({ admissionIds: [A] })).ok).toBe(false);
    role = "owner";
    expect((await markManyChecked({ admissionIds: [] })).ok).toBe(false);
    const many = Array.from({ length: 51 }, (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`);
    expect((await markManyChecked({ admissionIds: many })).ok).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });
});
