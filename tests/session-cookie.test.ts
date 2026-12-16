import { afterEach, describe, expect, it, vi } from "vitest";
import { getSessionCookieOptions, shouldUseSecureSessionCookie } from "@/lib/session-cookie";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("session cookie transport security", () => {
  it("allows the configured HTTP LAN origin in production", () => {
    vi.stubEnv("NODE_ENV", "production");

    expect(shouldUseSecureSessionCookie("http://192.168.100.246:3000/login")).toBe(false);
    expect(getSessionCookieOptions("http://192.168.100.246:3000/api/auth/login").secure).toBe(false);
  });

  it("uses the trusted browser origin when the server URL differs", () => {
    vi.stubEnv("NODE_ENV", "production");

    expect(shouldUseSecureSessionCookie("http://localhost:3000/api/auth/login", "http://192.168.100.246:3000")).toBe(false);
    expect(getSessionCookieOptions(
      "http://localhost:3000/api/auth/login",
      undefined,
      "http://192.168.100.246:3000/login",
    ).secure).toBe(false);
  });

  it("keeps Secure enabled for other production origins", () => {
    vi.stubEnv("NODE_ENV", "production");

    expect(shouldUseSecureSessionCookie("https://clinica.example/login")).toBe(true);
    expect(shouldUseSecureSessionCookie("http://192.168.100.247:3000/login")).toBe(true);
    expect(getSessionCookieOptions("https://clinica.example/api/auth/login").secure).toBe(true);
  });

  it("does not mark development cookies Secure", () => {
    vi.stubEnv("NODE_ENV", "development");

    expect(shouldUseSecureSessionCookie("http://192.168.100.246:3000/login")).toBe(false);
  });
});
