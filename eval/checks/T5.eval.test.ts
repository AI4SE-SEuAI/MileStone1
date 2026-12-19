import { describe, expect, it } from "vitest";
import {
  convertTemperature,
  formatCityTemperature,
} from "@/services/weather/temperature_converter";

describe("Eval T5: seeded bug fix in temperature_converter", () => {
  it("formats 0°C properly instead of returning a dash", () => {
    expect(formatCityTemperature(0, "celsius")).toBe("0.0°C");
    expect(formatCityTemperature(0, "fahrenheit")).toBe("32.0°F");
    expect(formatCityTemperature(null, "celsius")).toBe("—");
  });

  it("converts Fahrenheit to Celsius accurately", () => {
    expect(convertTemperature(32, "fahrenheit")).toBeCloseTo(0, 4);
    expect(convertTemperature(212, "fahrenheit")).toBeCloseTo(100, 4);
    expect(convertTemperature(68, "fahrenheit")).toBeCloseTo(20, 4);
  });

  it("still converts Celsius to Fahrenheit accurately", () => {
    expect(convertTemperature(0, "celsius")).toBeCloseTo(32, 4);
    expect(convertTemperature(100, "celsius")).toBeCloseTo(212, 4);
  });
});
