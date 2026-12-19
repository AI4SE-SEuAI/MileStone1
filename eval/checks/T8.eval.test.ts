import { describe, expect, it } from "vitest";
import { compareCities } from "@/services/weather/compare_cities";
import type { FetchLike } from "@/services/weather/http";

function jsonResponse(payload: unknown): Response {
  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

describe("Eval T8: compareCities", () => {
  it("collects successes and failures without throwing and identifies warmestCity", async () => {
    const fetchImpl: FetchLike = async (input) => {
      const url = String(input);
      if (url.includes("geocoding-api.open-meteo.com")) {
        if (url.includes("name=Hannover")) {
          return jsonResponse({
            results: [{ name: "Hannover", latitude: 52.37, longitude: 9.73 }],
          });
        }
        if (url.includes("name=Hanoi")) {
          return jsonResponse({
            results: [{ name: "Hanoi", latitude: 21.02, longitude: 105.83 }],
          });
        }
        return jsonResponse({ results: [] });
      }

      if (url.includes("latitude=52.37")) {
        return jsonResponse({
          timezone: "Europe/Berlin",
          current: {
            time: "2026-10-29T12:00",
            temperature_2m: 12,
            relative_humidity_2m: 70,
            weather_code: 2,
            wind_speed_10m: 15,
          },
          daily: {
            time: ["2026-10-29"],
            weather_code: [2],
            temperature_2m_max: [14],
            temperature_2m_min: [8],
          },
        });
      }

      return jsonResponse({
        timezone: "Asia/Bangkok",
        current: {
          time: "2026-10-29T18:00",
          temperature_2m: 28,
          relative_humidity_2m: 80,
          weather_code: 1,
          wind_speed_10m: 10,
        },
        daily: {
          time: ["2026-10-29"],
          weather_code: [1],
          temperature_2m_max: [30],
          temperature_2m_min: [24],
        },
      });
    };

    const comparison = await compareCities(
      ["Hannover", "Atlantis", "Hanoi"],
      { fetchImpl },
    );

    expect(comparison.results.map((r) => r.city)).toEqual(["Hannover", "Hanoi"]);
    expect(comparison.errors).toHaveLength(1);
    expect(comparison.errors[0]?.city).toBe("Atlantis");
    expect(comparison.errors[0]?.error.code).toBe("EMPTY_RESULT");
    expect(comparison.warmestCity).toBe("Hanoi");
  });

  it("returns warmestCity = null when all cities fail", async () => {
    const fetchImpl: FetchLike = async () => jsonResponse({ results: [] });
    const comparison = await compareCities(["Nowhere"], { fetchImpl });
    expect(comparison.results).toEqual([]);
    expect(comparison.errors).toHaveLength(1);
    expect(comparison.warmestCity).toBeNull();
  });
});
