import { describe, expect, it } from "vitest";
import { summarizeForecast } from "@/services/weather/forecast";
import { summarizeForecast as reExported } from "@/services/weather";
import type { DailyForecast } from "@/types/weather";

describe("Eval T4: summarizeForecast", () => {
  it("re-exports summarizeForecast from weather index", () => {
    expect(reExported).toBe(summarizeForecast);
  });

  it("returns null for an empty forecast array", () => {
    expect(summarizeForecast([])).toBeNull();
  });

  it("computes min/max temps, warmest/coldest dates, and rainyDays", () => {
    const days: DailyForecast[] = [
      { date: "2026-10-29", condition: "Overcast", temperatureMaxC: 14, temperatureMinC: 7, weatherCode: 3 },
      { date: "2026-10-30", condition: "Slight rain", temperatureMaxC: 12, temperatureMinC: 8, weatherCode: 61 },
      { date: "2026-10-31", condition: "Clear sky", temperatureMaxC: 19, temperatureMinC: 6, weatherCode: 0 },
      { date: "2026-11-01", condition: "Fog", temperatureMaxC: 11, temperatureMinC: 2, weatherCode: 45 },
      { date: "2026-11-02", condition: "Thunderstorm", temperatureMaxC: 15, temperatureMinC: 5, weatherCode: 95 },
    ];

    expect(summarizeForecast(days)).toEqual({
      minTempC: 2,
      maxTempC: 19,
      warmestDate: "2026-10-31",
      coldestDate: "2026-11-01",
      rainyDays: 2,
    });
  });
});
