import { describe, expect, it } from "vitest";
import {
  convertWindSpeed,
  formatWindSpeed,
} from "@/services/weather/wind_converter";

describe("Eval T1: wind_converter", () => {
  it("converts km/h to mph accurately", () => {
    expect(convertWindSpeed(0, "kmh")).toBeCloseTo(0, 4);
    expect(convertWindSpeed(100, "kmh")).toBeCloseTo(62.1371, 3);
    expect(convertWindSpeed(16.09344, "kmh")).toBeCloseTo(10, 2);
  });

  it("converts mph to km/h accurately", () => {
    expect(convertWindSpeed(0, "mph")).toBeCloseTo(0, 4);
    expect(convertWindSpeed(62.1371, "mph")).toBeCloseTo(100, 2);
  });

  it("formats wind speed in km/h and mph with 1 decimal place", () => {
    expect(formatWindSpeed(18.2, "kmh")).toBe("18.2 km/h");
    expect(formatWindSpeed(100, "mph")).toBe("62.1 mph");
  });
});
