import { describe, expect, it } from "vitest";
import { summarizeForecast } from "./forecast_summary";

describe("eval task 7: weekly forecast summary", () => {
  it("returns the min, max, and mean for a week", () => {
    const daily = [
      { temperatureMinC: 5, temperatureMaxC: 15 },
      { temperatureMinC: 2, temperatureMaxC: 10 },
    ] as never;

    expect(summarizeForecast(daily)).toEqual({ minC: 2, maxC: 15, meanC: 8 });
  });

  it("handles a single day", () => {
    expect(
      summarizeForecast([{ temperatureMinC: 3, temperatureMaxC: 9 }] as never),
    ).toEqual({ minC: 3, maxC: 9, meanC: 6 });
  });

  it("returns null for an empty forecast", () => {
    expect(summarizeForecast([] as never)).toBeNull();
  });
});
