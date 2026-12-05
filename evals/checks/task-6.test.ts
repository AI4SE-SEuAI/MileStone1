import { describe, expect, it } from "vitest";
import { requestJson } from "./http";
import type { FetchLike } from "./http";

function jsonResponse(payload: unknown): Response {
  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

describe("eval task 6: transient retry", () => {
  it("retries one network failure and returns the successful response", async () => {
    let calls = 0;
    const fetchImpl: FetchLike = async () => {
      calls += 1;
      if (calls === 1) {
        throw new TypeError("network down");
      }
      return jsonResponse({ ok: true });
    };

    const result = await requestJson("https://example.com/data", {
      fetchImpl,
      retries: 1,
    });

    expect(result.ok).toBe(true);
    expect(calls).toBe(2);
  });

  it("returns NETWORK_ERROR after all attempts fail", async () => {
    let calls = 0;
    const fetchImpl: FetchLike = async () => {
      calls += 1;
      throw new TypeError("network down");
    };

    const result = await requestJson("https://example.com/data", {
      fetchImpl,
      retries: 1,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("NETWORK_ERROR");
    }
    expect(calls).toBe(2);
  });
});
