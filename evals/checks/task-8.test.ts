import { describe, expect, it } from "vitest";
import {
  UNIT_STORAGE_KEY,
  loadUnit,
  saveUnit,
} from "./unit_preference";

function makeStorage() {
  const map = new Map<string, string>();

  return {
    map,
    storage: {
      getItem: (key: string) => map.get(key) ?? null,
      setItem: (key: string, value: string) => {
        map.set(key, value);
      },
    },
  };
}

describe("eval task 8: unit preference", () => {
  it("defaults to Celsius when nothing is stored", () => {
    const { storage } = makeStorage();

    expect(loadUnit(storage)).toBe("celsius");
  });

  it("saves and loads Fahrenheit", () => {
    const { storage } = makeStorage();

    saveUnit(storage, "fahrenheit");
    expect(loadUnit(storage)).toBe("fahrenheit");
  });

  it("ignores an invalid stored value", () => {
    const { map, storage } = makeStorage();
    map.set(UNIT_STORAGE_KEY, "kelvin");

    expect(loadUnit(storage)).toBe("celsius");
  });
});
