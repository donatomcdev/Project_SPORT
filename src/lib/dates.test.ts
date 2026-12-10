import { describe, expect, it } from "vitest";

import {
  formatLaPaz,
  fromLaPazLocal,
  nextDateKeysLaPaz,
  toDateKeyLaPaz,
} from "./dates";

describe("dates (America/La_Paz, UTC-4)", () => {
  it("converts La Paz wall-clock time to UTC", () => {
    expect(fromLaPazLocal("2026-12-10", "19:00").toISOString()).toBe(
      "2026-12-10T23:00:00.000Z",
    );
  });
  it("formats a UTC instant in La Paz time", () => {
    expect(formatLaPaz("2026-12-11T02:30:00Z")).toBe("10/12/2026 22:30");
  });
  it("uses the La Paz calendar day, not UTC's", () => {
    // 01:00 UTC on the 11th is still the 10th in La Paz.
    expect(toDateKeyLaPaz("2026-12-11T01:00:00Z")).toBe("2026-12-10");
  });
  it("lists today plus N days", () => {
    const keys = nextDateKeysLaPaz(30, new Date("2026-12-11T01:00:00Z"));
    expect(keys).toHaveLength(31);
    expect(keys[0]).toBe("2026-12-10");
    expect(keys[30]).toBe("2027-01-09");
  });
});
