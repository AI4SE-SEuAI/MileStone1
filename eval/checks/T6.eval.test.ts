import { describe, expect, it } from "vitest";
import { fetchForecast } from "@/services/weather/forecast";
import type { FetchLike } from "@/services/weather/http";
import type { GeoLocation } from "@/types/weather";

const location: GeoLocation = {
  name: "Hannover",
  latitude: 52.37,
  longitude: 9.73,
};

function jsonResponse(payload: unknown): Response {
  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

function validPayload() {
  return {
    timezone: "Europe/Berlin",
    current: {
      time: "2026-10-29T12:00",
      temperature_2m: 13.4,
      relative_humidity_2m: 72,
      weather_code: 3,
      wind_speed_10m: 18.2,
    },
    daily: {
      time: ["2026-10-29"],
      weather_code: [3],
      temperature_2m_max: [14],
      temperature_2m_min: [7],
    },
  };
}

describe("Eval T6: fetchForecast bounds validation", () => {
  it("rejects humidity outside 0..100", async () => {
    for (const badHumidity of [-5, 105]) {
      const payload = validPayload();
      payload.current.relative_humidity_2m = badHumidity;
      const fetchImpl: FetchLike = async () => jsonResponse(payload);
      const result = await fetchForecast(location, { fetchImpl });
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe("INVALID_RESPONSE");
      }
    }
  });

  it("rejects negative wind speed", async () => {
    const payload = validPayload();
    payload.current.wind_speed_10m = -1;
    const fetchImpl: FetchLike = async () => jsonResponse(payload);
    const result = await fetchForecast(location, { fetchImpl });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("INVALID_RESPONSE");
    }
  });

  it("rejects daily entry where min > max", async () => {
    const payload = validPayload();
    payload.daily.temperature_2m_min = [18];
    payload.daily.temperature_2m_max = [12];
    const fetchImpl: FetchLike = async () => jsonResponse(payload);
    const result = await fetchForecast(location, { fetchImpl });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("INVALID_RESPONSE");
    }
  });

  it("still accepts boundary valid values (humidity 0 or 100, wind 0, min === max)", async () => {
    const payload = validPayload();
    payload.current.relative_humidity_2m = 0;
    payload.current.wind_speed_10m = 0;
    payload.daily.temperature_2m_min = [10];
    payload.daily.temperature_2m_max = [10];
    const fetchImpl: FetchLike = async () => jsonResponse(payload);
    const result = await fetchForecast(location, { fetchImpl });
    expect(result.ok).toBe(true);
  });
});
