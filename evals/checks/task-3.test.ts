import { describe, expect, it } from "vitest";
import { formatLocation } from "./geocoding";

describe("eval task 3: location label", () => {
  it("combines city and country", () => {
    expect(
      formatLocation({ name: "Hannover", country: "Germany" } as never),
    ).toBe("Hannover, Germany");
  });

  it("omits a missing country", () => {
    expect(formatLocation({ name: "Hannover" } as never)).toBe("Hannover");
  });

  it("handles a missing name", () => {
    expect(formatLocation({} as never)).toBe("Unknown location");
  });
});
