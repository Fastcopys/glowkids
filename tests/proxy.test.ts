import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";

describe("API CORS", () => {
  it("allows credentialed requests and preflight from the configured origin", () => {
    const request = new NextRequest("http://api.example.test/api/appointments", {
      method: "OPTIONS",
      headers: {
        origin: "http://192.168.100.246:3000",
        "access-control-request-method": "POST",
        "access-control-request-headers": "content-type",
      },
    });

    const response = proxy(request);

    expect(response.status).toBe(204);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("http://192.168.100.246:3000");
    expect(response.headers.get("Access-Control-Allow-Credentials")).toBe("true");
    expect(response.headers.get("Access-Control-Allow-Methods")).toContain("POST");
    expect(response.headers.get("Access-Control-Allow-Headers")).toContain("Content-Type");
  });

  it("does not grant CORS access to other origins", () => {
    const request = new NextRequest("http://api.example.test/api/appointments", {
      headers: { origin: "http://192.168.100.247:3000" },
    });

    const response = proxy(request);

    expect(response.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });
});
