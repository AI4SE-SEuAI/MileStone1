import { describe, expect, it } from "vitest";
import { classifyWeatherCode } from "@/services/weather/conditions";
import { classifyWeatherCode as reExported } from "@/services/weather";

describe("Eval T2: classifyWeatherCode", () => {
  it("re-exports classifyWeatherCode from weather index", () => {
    expect(reExported).toBe(classifyWeatherCode);
  });

  it("classifies clear codes", () => {
    expect(classifyWeatherCode(0)).toBe("clear");
    expect(classifyWeatherCode(1)).toBe("clear");
  });

  it("classifies cloudy codes", () => {
    for (const code of [2, 3, 45, 48]) {
      expect(classifyWeatherCode(code)).toBe("cloudy");
    }
  });

  it("classifies precipitation codes", () => {
    for (const code of [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 85]) {
      expect(classifyWeatherCode(code)).toBe("precip");
    }
  });

  it("classifies severe codes", () => {
    for (const code of [82, 86, 95, 96, 99]) {
      expect(classifyWeatherCode(code)).toBe("severe");
    }
  });

  it("returns unknown for unmapped codes", () => {
    expect(classifyWeatherCode(-1)).toBe("unknown");
    expect(classifyWeatherCode(42)).toBe("unknown");
    expect(classifyWeatherCode(999)).toBe("unknown");
  });
});
