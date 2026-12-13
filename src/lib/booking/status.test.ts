import { describe, expect, it } from "vitest";

import {
  canCustomerCancel,
  formatCountdown,
  isAwaitingPayment,
  isLateCancellation,
  isUpcoming,
  paymentLine,
  statusBadges,
  type BookingSummary,
} from "./status";

const NOW = Date.parse("2026-12-13T20:00:00Z");
const H = 3_600_000;

function booking(over: Partial<BookingSummary> = {}): BookingSummary {
  return {
    id: "b1",
    code: "VS-1",
    startsAt: new Date(NOW + 24 * H).toISOString(),
    endsAt: new Date(NOW + 25 * H).toISOString(),
    status: "confirmed",
    receiptReview: "pending_review",
    totalPrice: 150,
    depositAmount: 30,
    amountPaid: 0,
    expiresAt: null,
    cancelReason: null,
    depositRetained: false,
    noShow: false,
    ...over,
  };
}

describe("statusBadges", () => {
  it("labels each state", () => {
    expect(statusBadges(booking({ status: "pending", receiptReview: "not_uploaded" }))[0].label).toBe("Pendiente de pago");
    expect(statusBadges(booking())[0].label).toBe("Comprobante por revisar");
    expect(statusBadges(booking({ receiptReview: "approved" }))[0].label).toBe("Confirmada");
    expect(statusBadges(booking({ status: "cancelled" }))[0].label).toBe("Cancelada");
    expect(statusBadges(booking({ noShow: true })).map((b) => b.label)).toContain("No asistió");
  });
});

describe("tabs and actions", () => {
  it("sends finished, cancelled and expired bookings to the history", () => {
    expect(isUpcoming(booking(), NOW)).toBe(true);
    expect(isUpcoming(booking({ status: "cancelled" }), NOW)).toBe(false);
    expect(isUpcoming(booking({ endsAt: new Date(NOW - H).toISOString() }), NOW)).toBe(false);
    const expired = booking({ status: "pending", expiresAt: new Date(NOW - 1000).toISOString() });
    expect(isUpcoming(expired, NOW)).toBe(false);
    expect(isAwaitingPayment(expired, NOW)).toBe(false);
  });

  it("lets the customer cancel only before the start", () => {
    expect(canCustomerCancel(booking(), NOW)).toBe(true);
    expect(canCustomerCancel(booking({ startsAt: new Date(NOW - 1).toISOString() }), NOW)).toBe(false);
  });
});

describe("isLateCancellation (RN-12)", () => {
  it("warns when less than 12 h remain and a deposit was sent", () => {
    expect(isLateCancellation(booking(), NOW, 12)).toBe(false);
    expect(isLateCancellation(booking({ startsAt: new Date(NOW + 11 * H).toISOString() }), NOW, 12)).toBe(true);
  });

  it("does not warn when nothing was paid", () => {
    const unpaid = booking({ startsAt: new Date(NOW + 2 * H).toISOString(), receiptReview: "not_uploaded", status: "pending" });
    expect(isLateCancellation(unpaid, NOW, 12)).toBe(false);
  });
});

describe("paymentLine and countdown", () => {
  it("shows deposit and balance", () => {
    expect(paymentLine(booking())).toEqual({ label: "Adelanto enviado", paid: 30, balance: 120 });
    expect(paymentLine(booking({ amountPaid: 30, receiptReview: "approved" }))).toEqual({ label: "Adelanto pagado", paid: 30, balance: 120 });
  });

  it("formats the countdown", () => {
    expect(formatCountdown(9 * 60_000 + 42_000)).toBe("09:42");
    expect(formatCountdown(-5)).toBe("00:00");
  });
});
