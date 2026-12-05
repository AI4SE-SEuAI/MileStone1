import { describe, expect, it } from "vitest";
import { convertWindSpeed } from "./wind_speed_converter";

describe("eval task 1: wind speed", () => {
  it("converts kilometres per hour to miles per hour", () => {
    expect(convertWindSpeed(100, "kph", "mph")).toBeCloseTo(62.1371, 4);
  });

  it("converts miles per hour to kilometres per hour", () => {
    expect(convertWindSpeed(62.1371, "mph", "kph")).toBeCloseTo(100, 3);
  });

  it("keeps the same unit and handles zero", () => {
    expect(convertWindSpeed(12.5, "kph", "kph")).toBe(12.5);
    expect(convertWindSpeed(12.5, "mph", "mph")).toBe(12.5);
    expect(convertWindSpeed(0, "kph", "mph")).toBe(0);
  });
});
