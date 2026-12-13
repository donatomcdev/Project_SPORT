import { describe, expect, it } from "vitest";

import { formatBs, formatBsShort } from "./money";

// formatBs uses a non-breaking space after "Bs".
const bs = (text: string) => text.replace(" ", "\u00A0");

describe("formatBs", () => {
  it("formats bolivianos with dot thousands and comma decimals", () => {
    expect(formatBs(1250)).toBe(bs("Bs 1.250,00"));
    expect(formatBs(16)).toBe(bs("Bs 16,00"));
  });
  it("accepts numeric strings and nullish values", () => {
    expect(formatBs("80.5")).toBe(bs("Bs 80,50"));
    expect(formatBs(null)).toBe(bs("Bs 0,00"));
  });
});

describe("formatBsShort", () => {
  it("drops zero decimals", () => {
    expect(formatBsShort(80)).toBe(bs("Bs 80"));
    expect(formatBsShort(1250)).toBe(bs("Bs 1.250"));
  });
});
