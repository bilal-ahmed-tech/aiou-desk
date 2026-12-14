import { describe, expect, it } from "vitest";
import { GET } from "@/app/api/health/route";

describe("the health check", () => {
  it("says ok, shares nothing else, and is never cached", async () => {
    const res = GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok" });
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });
});
