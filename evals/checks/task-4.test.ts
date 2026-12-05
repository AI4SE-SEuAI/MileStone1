import { describe, expect, it } from "vitest";
import { fetchForecast } from "./forecast";
import { getWeather } from "./weather";
import type { FetchLike } from "./http";

const forecastPayload = {
  timezone: "Europe/Berlin",
  current: {
    time: "2026-11-12T09:30",
    temperature_2m: 13.4,
    relative_humidity_2m: 72,
    weather_code: 3,
    wind_speed_10m: 18.2,
    apparent_temperature: 11.5,
  },
  daily: {
    time: ["2026-11-12"],
    weather_code: [3],
    temperature_2m_max: [14],
    temperature_2m_min: [7],
  },
};

function jsonResponse(payload: unknown): Response {
  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

const forecastFetch: FetchLike = async () => jsonResponse(forecastPayload);

const weatherFetch: FetchLike = async (input) => {
  const url = new URL(String(input));

  if (url.hostname.includes("geocoding-api")) {
    return jsonResponse({
      results: [{ name: "Hannover", latitude: 52.37, longitude: 9.73 }],
    });
  }

  return jsonResponse(forecastPayload);
};

describe("eval task 4: feels-like temperature", () => {
  it("parses apparent_temperature in the forecast", async () => {
    const result = await fetchForecast(
      { name: "Hannover", latitude: 52.37, longitude: 9.73 },
      { fetchImpl: forecastFetch },
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.current.feelsLikeC).toBe(11.5);
    }
  });

  it("maps feelsLikeC into the Weather object", async () => {
    const result = await getWeather("Hannover", { fetchImpl: weatherFetch });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.feelsLikeC).toBe(11.5);
    }
  });
});
