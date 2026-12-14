import { describe, expect, it } from "vitest";

import { notificationHref, notificationTime, notificationTone } from "./notifications";

describe("notificationTime", () => {
  const now = new Date("2026-12-14T18:00:00Z"); // 14:00 in La Paz

  it("shows minutes and hours for today", () => {
    expect(notificationTime("2026-12-14T17:59:40Z", now)).toBe("Ahora");
    expect(notificationTime("2026-12-14T17:55:00Z", now)).toBe("Hace 5 min");
    expect(notificationTime("2026-12-14T15:00:00Z", now)).toBe("Hace 3 h");
  });

  it("uses La Paz days for yesterday and older", () => {
    // 02:00 UTC on the 14th is still the 13th (22:00) in La Paz.
    expect(notificationTime("2026-12-14T02:00:00Z", now)).toBe("Ayer 22:00");
    expect(notificationTime("2026-12-10T13:00:00Z", now)).toBe("10 dic 09:00");
  });
});

describe("notificationHref", () => {
  it("sends staff to the booking and customers to their bookings", () => {
    expect(notificationHref({ type: "receipt_uploaded", bookingId: "b1" }, true)).toBe("/admin/reservas/b1");
    expect(notificationHref({ type: "payment_approved", bookingId: "b1" }, false)).toBe("/mis-reservas");
    expect(notificationHref({ type: "account_blocked", bookingId: null }, false)).toBe("/perfil");
    expect(notificationHref({ type: "customer_blocked", bookingId: null }, true)).toBe("/admin/clientes?f=bloqueados");
  });
});

describe("notificationTone", () => {
  it("maps types to state colours", () => {
    expect(notificationTone("receipt_uploaded")).toBe("review");
    expect(notificationTone("payment_rejected")).toBe("danger");
    expect(notificationTone("unknown")).toBe("info");
  });
});
