import { describe, expect, it } from "vitest";
import { resolveCity } from "@/services/weather/geocoding";
import type { FetchLike } from "@/services/weather/http";

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("Eval T3: city query validation", () => {
  it("collapses consecutive internal whitespace before querying Open-Meteo", async () => {
    let requestedUrl = "";
    const fetchImpl: FetchLike = async (input) => {
      requestedUrl = String(input);
      return jsonResponse({
        results: [{ name: "New York", latitude: 40.71, longitude: -74.01 }],
      });
    };

    const result = await resolveCity("   New    York   ", { fetchImpl });
    expect(result.ok).toBe(true);
    const parsed = new URL(requestedUrl);
    expect(parsed.searchParams.get("name")).toBe("New York");
  });

  it("rejects queries longer than 100 characters without calling fetch", async () => {
    let called = false;
    const fetchImpl: FetchLike = async () => {
      called = true;
      return jsonResponse({ results: [] });
    };

    const longName = "a".repeat(101);
    const result = await resolveCity(longName, { fetchImpl });
    expect(called).toBe(false);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("INVALID_INPUT");
    }
  });

  it("rejects digits-only queries without calling fetch", async () => {
    let called = false;
    const fetchImpl: FetchLike = async () => {
      called = true;
      return jsonResponse({ results: [] });
    };

    const result = await resolveCity("  12345  ", { fetchImpl });
    expect(called).toBe(false);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("INVALID_INPUT");
    }
  });
});
