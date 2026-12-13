import { describe, expect, it } from "vitest";

import {
  agendaTone,
  buildDayTimeline,
  parseDateKey,
  rangeBounds,
  weekKeys,
  weekStartKey,
  type AgendaBooking,
} from "./agenda";

const bk = (start: string, end: string, over: Partial<AgendaBooking> = {}): AgendaBooking => ({
  id: start,
  code: "VS-1",
  startsAt: start,
  endsAt: end,
  status: "confirmed",
  receiptReview: "approved",
  noShow: false,
  source: "online",
  expiresAt: null,
  name: "Ana",
  ...over,
});

describe("agendaTone", () => {
  it("follows the state colors", () => {
    expect(agendaTone(bk("a", "b", { status: "pending" }))).toBe("pending");
    expect(agendaTone(bk("a", "b", { receiptReview: "pending_review" }))).toBe("review");
    expect(agendaTone(bk("a", "b", { status: "cancelled", noShow: true }))).toBe("cancelled");
    expect(agendaTone(bk("a", "b", { noShow: true }))).toBe("noshow");
    expect(agendaTone(bk("a", "b"))).toBe("confirmed");
  });
});

describe("buildDayTimeline", () => {
  const range = { start: "2026-12-11T20:00:00.000Z", end: "2026-12-12T03:00:00.000Z" }; // 16:00–23:00

  it("adds free gaps between bookings and ignores cancelled ones", () => {
    const items = buildDayTimeline(
      [range],
      [
        bk("2026-12-11T20:00:00.000Z", "2026-12-11T21:00:00.000Z", { status: "cancelled" }),
        bk("2026-12-11T22:00:00.000Z", "2026-12-11T23:00:00.000Z"),
      ],
    );
    expect(items.map((i) => `${i.kind} ${i.start.slice(11, 16)}-${i.end.slice(11, 16)}`)).toEqual([
      "booking 20:00-21:00",
      "free 20:00-22:00",
      "booking 22:00-23:00",
      "free 23:00-03:00",
    ]);
  });

  it("returns only free time on an empty day", () => {
    expect(buildDayTimeline([range], [])).toHaveLength(1);
  });
});

describe("dates", () => {
  it("finds the Monday of the week", () => {
    expect(weekStartKey("2026-12-10")).toBe("2026-12-07"); // Thursday
    expect(weekStartKey("2026-12-13")).toBe("2026-12-07"); // Sunday
    expect(weekStartKey("2026-12-07")).toBe("2026-12-07");
    expect(weekKeys("2026-12-07").at(-1)).toBe("2026-12-13");
  });

  it("builds UTC bounds of La Paz days", () => {
    expect(rangeBounds("2026-12-10", "2026-12-10")).toEqual({
      from: "2026-12-10T04:00:00.000Z",
      to: "2026-12-11T04:00:00.000Z",
    });
  });

  it("validates date params", () => {
    expect(parseDateKey("2026-12-10")).toBe("2026-12-10");
    expect(parseDateKey("hola", new Date("2026-12-11T02:00:00Z"))).toBe("2026-12-10");
  });
});

describe("opening hours", () => {
  const hours = [
    { weekday: 5, openTime: "08:00:00", closeTime: "12:30:00" },
    { weekday: 5, openTime: "19:00:00", closeTime: "00:00:00" },
  ];
  it("turns a day's ranges into instants", async () => {
    const { openingRangesFor, startTimesFor, maxMinutesFrom } = await import("./agenda");
    expect(openingRangesFor(hours, "2026-12-11")).toEqual([
      { start: "2026-12-11T12:00:00.000Z", end: "2026-12-11T16:30:00.000Z" },
      { start: "2026-12-11T23:00:00.000Z", end: "2026-12-12T04:00:00.000Z" },
    ]);
    const times = startTimesFor(hours, "2026-12-11");
    expect(times[0]).toBe("08:00");
    expect(times).toContain("11:30");
    expect(times).not.toContain("12:00");
    expect(times.at(-1)).toBe("23:00");
    expect(maxMinutesFrom(hours, "2026-12-11", "22:00")).toBe(120);
    expect(openingRangesFor(hours, "2026-12-12")).toEqual([]);
  });
});
