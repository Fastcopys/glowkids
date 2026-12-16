import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth";

describe("password hashing", () => {
  it("verifies the matching password", async () => {
    const hash = await hashPassword("ClaveSegura#2026");
    await expect(verifyPassword("ClaveSegura#2026", hash)).resolves.toBe(true);
  });

  it("rejects a different password", async () => {
    const hash = await hashPassword("ClaveSegura#2026");
    await expect(verifyPassword("OtraClave#2026", hash)).resolves.toBe(false);
  });

  it("rejects malformed hashes", async () => {
    await expect(verifyPassword("ClaveSegura#2026", "invalid")).resolves.toBe(false);
  });
});
