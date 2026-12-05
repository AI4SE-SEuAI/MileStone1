import { describe, expect, it } from "vitest";
import { createCachedCityResolver } from "./city_cache";

describe("eval task 5: geocoding cache", () => {
  it("reuses a cached lookup and ignores case", async () => {
    let calls = 0;
    let now = 0;
    const resolve = async (city: string) => {
      calls += 1;
      return { city };
    };
    const cached = createCachedCityResolver(resolve, {
      ttlMs: 1000,
      now: () => now,
    });

    await expect(cached("Berlin")).resolves.toEqual({ city: "Berlin" });
    await expect(cached(" berlin ")).resolves.toEqual({ city: "Berlin" });
    expect(calls).toBe(1);
  });

  it("looks the city up again after the TTL and for a new city", async () => {
    let calls = 0;
    let now = 0;
    const resolve = async (city: string) => {
      calls += 1;
      return { city };
    };
    const cached = createCachedCityResolver(resolve, {
      ttlMs: 1000,
      now: () => now,
    });

    await cached("Berlin");
    now = 1001;
    await cached("Berlin");
    expect(calls).toBe(2);

    await cached("Hanoi");
    expect(calls).toBe(3);
  });
});
