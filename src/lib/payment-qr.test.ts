import { describe, expect, it } from "vitest";

import { paymentQrStatus, qrAgeLabel } from "./payment-qr";

const now = new Date("2026-12-20T14:00:00Z"); // Sunday 10:00 La Paz

describe("paymentQrStatus", () => {
  it("is missing without a QR", () => {
    expect(paymentQrStatus(null, null, now)).toEqual({ state: "missing" });
  });
  it("is ok within the week", () => {
    expect(paymentQrStatus("qr.png", "2026-12-14T13:00:00Z", now)).toEqual({ state: "ok", days: 6 });
  });
  it("is stale from day 7 (La Paz days, not UTC)", () => {
    // 13/12 23:30 La Paz = 14/12 03:30 UTC → 7 La Paz days before 20/12
    expect(paymentQrStatus("qr.png", "2026-12-14T03:30:00Z", now)).toEqual({ state: "stale", days: 7 });
  });
  it("treats an unknown upload date as stale", () => {
    expect(paymentQrStatus("qr.png", null, now).state).toBe("stale");
  });
});

describe("qrAgeLabel", () => {
  it("speaks Spanish", () => {
    expect(qrAgeLabel(0)).toBe("Subido hoy");
    expect(qrAgeLabel(1)).toBe("Subido ayer");
    expect(qrAgeLabel(4)).toBe("Subido hace 4 días");
  });
});
