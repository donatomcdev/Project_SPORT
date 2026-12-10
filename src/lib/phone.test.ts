import { describe, expect, it } from "vitest";

import {
  formatLocalPhone,
  formatPhone,
  isValidBolivianMobile,
  toLocalDigits,
  toStoredPhone,
} from "./phone";

describe("phone helpers", () => {
  it("normalizes local input with spaces", () => {
    expect(toLocalDigits("7123 4567")).toBe("71234567");
    expect(toStoredPhone("7123 4567")).toBe("59171234567");
  });

  it("accepts an input that already has the +591 prefix", () => {
    expect(toLocalDigits("+591 7123-4567")).toBe("71234567");
    expect(isValidBolivianMobile("+591 7123 4567")).toBe(true);
  });

  it("rejects numbers that are not Bolivian mobiles", () => {
    expect(isValidBolivianMobile("2123 4567")).toBe(false); // landline
    expect(isValidBolivianMobile("7123 456")).toBe(false); // 7 digits
    expect(isValidBolivianMobile("")).toBe(false);
  });

  it("formats stored numbers for display", () => {
    expect(formatPhone("59171234567")).toBe("+591 7123 4567");
    expect(formatLocalPhone("59171234567")).toBe("7123 4567");
    expect(formatPhone(null)).toBe("");
  });
});
