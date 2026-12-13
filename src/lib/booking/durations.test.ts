import { describe, expect, it } from "vitest";

import {
  bookingEnd,
  canStartAt,
  formatDuration,
  validDurations,
  type Slot,
} from "./durations";

/** Builds consecutive 30-min slots from a La Paz-agnostic UTC base. */
function range(fromHour: number, toHour: number, busy: number[] = []): Slot[] {
  const slots: Slot[] = [];
  for (let t = fromHour * 60; t < toHour * 60; t += 30) {
    const start = new Date(Date.UTC(2026, 11, 18, 0, t)).toISOString();
    const end = new Date(Date.UTC(2026, 11, 18, 0, t + 30)).toISOString();
    slots.push({ start, end, isAvailable: !busy.includes(t / 60) });
  }
  return slots;
}

describe("validDurations", () => {
  it("offers 1 h and up, in 30-min steps, until the closing time", () => {
    const slots = range(20, 23); // 20:00 … 22:30
    expect(validDurations(slots, 0)).toEqual([60, 90, 120, 150, 180]);
    expect(validDurations(slots, 3)).toEqual([60, 90]); // from 21:30
  });

  it("stops at the first taken block", () => {
    const slots = range(19, 23, [21]); // 21:00 taken
    expect(validDurations(slots, 0)).toEqual([60, 90, 120]); // 19:00 → 21:00
  });

  it("returns nothing when there is less than the minimum free", () => {
    const slots = range(19, 23, [20]); // 19:30 is free, 20:00 taken
    expect(validDurations(slots, 1)).toEqual([]);
    expect(canStartAt(slots, 1)).toBe(false);
  });

  it("returns nothing for a taken or missing start", () => {
    const slots = range(19, 21, [19]);
    expect(validDurations(slots, 0)).toEqual([]);
    expect(validDurations(slots, 99)).toEqual([]);
  });

  it("does not cross a pause between opening ranges", () => {
    const slots = [...range(8, 12.5), ...range(19, 23)];
    const lastMorning = slots.findIndex((s) => s.start.includes("T11:30"));
    expect(validDurations(slots, lastMorning)).toEqual([60]); // 11:30 → 12:30
    const midMorning = lastMorning - 2; // 10:30
    expect(validDurations(slots, midMorning)).toEqual([60, 90, 120]);
  });

  it("respects a custom minimum", () => {
    const slots = range(18, 20);
    expect(validDurations(slots, 0, { minMinutes: 90 })).toEqual([90, 120]);
  });
});

describe("helpers", () => {
  it("computes the end instant", () => {
    expect(bookingEnd("2026-12-18T23:00:00.000Z", 90)).toBe(
      "2026-12-19T00:30:00.000Z",
    );
  });

  it("formats durations in Spanish", () => {
    expect(formatDuration(60)).toBe("1 h");
    expect(formatDuration(90)).toBe("1 h 30");
    expect(formatDuration(120)).toBe("2 h");
    expect(formatDuration(30)).toBe("30 min");
  });
});
