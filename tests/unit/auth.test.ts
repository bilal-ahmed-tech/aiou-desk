import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  claims: null as null | { sub: string; email?: string },
  profile: null as null | { full_name: string; role: "owner" | "assistant"; is_active: boolean },
  profileError: false,
}));

vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT:${to}`);
  },
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getClaims: async () => ({ data: state.claims ? { claims: state.claims } : null }) },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: state.profile,
            error: state.profileError ? { message: "boom" } : null,
          }),
        }),
      }),
    }),
  }),
}));

async function load() {
  vi.resetModules();
  return import("@/lib/auth");
}

beforeEach(() => {
  state.claims = null;
  state.profile = null;
  state.profileError = false;
});

describe("who is signed in", () => {
  it("is nobody when there is no sign-in", async () => {
    const { getCurrentUser } = await load();
    expect(await getCurrentUser()).toBeNull();
  });

  it("reads the role and active flag from the profile", async () => {
    state.claims = { sub: "u1", email: "a@b.c" };
    state.profile = { full_name: "Naeem", role: "owner", is_active: true };
    const { getCurrentUser } = await load();
    expect(await getCurrentUser()).toEqual({ id: "u1", email: "a@b.c", fullName: "Naeem", role: "owner", isActive: true, mustChangePassword: false });
  });

  it("treats a person with no profile as having no role and no access", async () => {
    state.claims = { sub: "u1" };
    const { getCurrentUser } = await load();
    expect(await getCurrentUser()).toMatchObject({ role: null, isActive: false, email: "" });
  });

  it("fails loudly when the profile lookup breaks, rather than pretending there is no access", async () => {
    state.claims = { sub: "u1" };
    state.profileError = true;
    const { getCurrentUser } = await load();
    await expect(getCurrentUser()).rejects.toThrow("Could not load your profile.");
  });
});

describe("the guards pages use", () => {
  it("send a signed-out visitor to the sign-in page", async () => {
    const { requireUser, requireActiveUser } = await load();
    await expect(requireUser()).rejects.toThrow("REDIRECT:/login");
    await expect(requireActiveUser()).rejects.toThrow("REDIRECT:/login");
  });

  it("send a person with no role to the no-access page", async () => {
    state.claims = { sub: "u1" };
    const { requireActiveUser } = await load();
    await expect(requireActiveUser()).rejects.toThrow("REDIRECT:/no-access");
  });

  it("send a switched-off assistant to the no-access page", async () => {
    state.claims = { sub: "u1" };
    state.profile = { full_name: "A", role: "assistant", is_active: false };
    const { requireActiveUser } = await load();
    await expect(requireActiveUser()).rejects.toThrow("REDIRECT:/no-access");
  });

  it("let an active assistant and an active owner in", async () => {
    state.claims = { sub: "u1" };
    state.profile = { full_name: "A", role: "assistant", is_active: true };
    let mod = await load();
    expect(await mod.requireActiveUser()).toMatchObject({ role: "assistant", isActive: true });
    state.profile = { full_name: "N", role: "owner", is_active: true };
    mod = await load();
    expect(await mod.requireActiveUser()).toMatchObject({ role: "owner" });
  });
});
