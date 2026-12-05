import { describe, expect, it } from "vitest";
import { getWeatherIcon } from "./conditions";

describe("eval task 2: weather icons", () => {
  it.each([
    [0, "clear"],
    [1, "partly-cloudy"],
    [2, "partly-cloudy"],
    [3, "cloudy"],
    [45, "fog"],
    [48, "fog"],
    [51, "drizzle"],
    [57, "drizzle"],
    [61, "rain"],
    [82, "rain"],
    [71, "snow"],
    [86, "snow"],
    [95, "thunder"],
    [99, "thunder"],
  ])("maps %i to %s", (code, icon) => {
    expect(getWeatherIcon(code)).toBe(icon);
  });

  it("falls back for unknown codes", () => {
    expect(getWeatherIcon(404)).toBe("unknown");
  });
});
