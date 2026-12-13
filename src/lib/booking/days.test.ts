import { describe, expect, it } from "vitest";

import { bookingDays, dayHeading, monthLabel, periodOf, weekdayOf } from "./days";

describe("booking days", () => {
  it("lists today plus the advance window in La Paz time", () => {
    // 2026-12-11 02:00 UTC is still Thursday 10 in La Paz (UTC-4).
    const days = bookingDays(2, new Set([1, 2, 3, 4, 5, 6]), new Date("2026-12-11T02:00:00Z"));
    expect(days.map((d) => d.key)).toEqual(["2026-12-10", "2026-12-11", "2026-12-12"]);
    expect(days[0]).toMatchObject({ weekdayShort: "JUE", dayNumber: "10", isToday: true, isClosed: false });
    expect(weekdayOf("2026-12-13")).toBe(0);
  });

  it("flags closed weekdays", () => {
    const days = bookingDays(3, new Set([1, 2, 3, 4, 5, 6]), new Date("2026-12-11T15:00:00Z"));
    expect(days.find((d) => d.key === "2026-12-13")?.isClosed).toBe(true);
  });

  it("formats headings in Spanish", () => {
    expect(dayHeading("2026-12-11")).toBe("Viernes 11");
    expect(monthLabel("2026-12-11")).toBe("Diciembre 2026");
  });

  it("splits the day into periods", () => {
    expect(periodOf("2026-12-11T12:00:00Z")).toBe("morning"); // 08:00 La Paz
    expect(periodOf("2026-12-11T17:00:00Z")).toBe("afternoon"); // 13:00
    expect(periodOf("2026-12-11T23:00:00Z")).toBe("night"); // 19:00
  });
});
