import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { formatDailyRange } from "@/services/weather/temperature_converter";

describe("Eval T7: formatDailyRange and WeatherSearch wiring", () => {
  it("formats daily temperature range in Celsius and Fahrenheit", () => {
    expect(formatDailyRange(10, 20, "celsius")).toBe("10.0°C – 20.0°C");
    expect(formatDailyRange(10, 20, "fahrenheit")).toBe("50.0°F – 68.0°F");
    expect(formatDailyRange(-5, 0, "celsius")).toBe("-5.0°C – 0.0°C");
  });

  it("uses formatDailyRange in WeatherSearch.tsx", () => {
    const componentPath = path.resolve(
      process.cwd(),
      "src/components/WeatherSearch.tsx",
    );
    const source = fs.readFileSync(componentPath, "utf-8");
    expect(source).toContain("formatDailyRange");
  });
});
