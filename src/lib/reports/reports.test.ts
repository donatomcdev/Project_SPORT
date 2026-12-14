import { describe, expect, it } from "vitest";

import { buildHeatmap, heatLevel } from "./occupancy";
import { parseGroup, parseRange, percentChange, periodLabel, previousRange, rangeLabel } from "./range";

const now = new Date("2026-12-14T15:00:00Z");

describe("ranges", () => {
  it("defaults to the current month and fixes bad input", () => {
    expect(parseRange(undefined, undefined, now)).toEqual({ from: "2026-12-01", to: "2026-12-31" });
    expect(parseRange("2026-12-10", "2026-12-01", now)).toEqual({ from: "2026-12-01", to: "2026-12-10" });
    expect(parseRange("2025-01-01", "2026-12-31", now).to).toBe("2026-01-01");
  });

  it("picks a grouping by length and builds the previous range", () => {
    expect(parseGroup(undefined, { from: "2026-12-01", to: "2026-12-07" })).toBe("day");
    expect(parseGroup(undefined, { from: "2026-12-01", to: "2026-12-31" })).toBe("week");
    expect(parseGroup("month", { from: "2026-12-01", to: "2026-12-07" })).toBe("month");
    expect(previousRange({ from: "2026-12-01", to: "2026-12-31" })).toEqual({ from: "2026-10-31", to: "2026-11-30" });
  });

  it("labels ranges and periods in Spanish", () => {
    expect(rangeLabel({ from: "2026-12-01", to: "2026-12-31" })).toBe("1 – 31 dic 2026");
    expect(rangeLabel({ from: "2026-11-28", to: "2026-12-04" })).toBe("28 nov – 4 dic 2026");
    expect(periodLabel("2026-11-30", "week", { from: "2026-12-01", to: "2026-12-31" })).toBe("1 – 6 dic");
    expect(periodLabel("2026-12-28", "week", { from: "2026-12-01", to: "2026-12-31" })).toBe("28 – 31 dic");
    expect(periodLabel("2026-12-01", "month", { from: "2026-12-01", to: "2026-12-31" })).toBe("dic 2026");
    expect(percentChange(112, 100)).toBe(12);
    expect(percentChange(5, 0)).toBeNull();
  });
});

describe("buildHeatmap", () => {
  it("joins 30-min slots into hours, Monday first", () => {
    const h = buildHeatmap([
      { weekday: 1, slotTime: "20:00:00", totalSlots: 4, bookedSlots: 4 },
      { weekday: 1, slotTime: "20:30:00", totalSlots: 4, bookedSlots: 2 },
      { weekday: 0, slotTime: "08:00:00", totalSlots: 4, bookedSlots: 0 },
    ]);
    expect(h.hours).toEqual([8, 20]);
    expect(h.days[0].cells).toEqual([{ pct: null, booked: 0, total: 0 }, { pct: 75, booked: 6, total: 8 }]);
    expect(h.days[6].cells[0].pct).toBe(0);
    expect(h.overall).toBe(50);
    expect(h.busiest).toEqual({ weekday: 1, hour: 20, pct: 75 });
    expect(heatLevel(null)).toBe(0);
    expect(heatLevel(75)).toBe(4);
  });
});
