import { describe, expect, it } from "vitest";

import {
  formatWeekdays,
  parseRules,
  weekBounds,
  weeklySchedule,
  whatsappLink,
  type OpeningRange,
} from "./court";

const r = (weekday: number, openTime: string, closeTime: string): OpeningRange => ({
  weekday,
  openTime: `${openTime}:00`,
  closeTime: `${closeTime}:00`,
});

describe("weeklySchedule", () => {
  it("groups consecutive days with the same ranges and marks closed days", () => {
    const ranges = [
      ...[1, 2, 3, 4].flatMap((d) => [r(d, "19:00", "23:00"), r(d, "08:00", "12:30")]),
      r(5, "08:00", "12:30"),
      r(5, "18:00", "23:30"),
      r(6, "08:00", "23:00"),
    ];
    expect(weeklySchedule(ranges)).toEqual([
      { label: "Lunes a jueves", ranges: ["08:00 – 12:30", "19:00 – 23:00"], weekdays: [1, 2, 3, 4] },
      { label: "Viernes", ranges: ["08:00 – 12:30", "18:00 – 23:30"], weekdays: [5] },
      { label: "Sábado", ranges: ["08:00 – 23:00"], weekdays: [6] },
      { label: "Domingo", ranges: [], weekdays: [0] },
    ]);
  });

  it("joins two days with 'y'", () => {
    const rows = weeklySchedule([r(6, "08:00", "23:00"), r(0, "08:00", "23:00")]);
    expect(rows.at(-1)?.label).toBe("Sábado y domingo");
  });
});

describe("other helpers", () => {
  it("finds the week bounds", () => {
    expect(weekBounds([r(1, "09:00", "12:00"), r(2, "08:00", "23:00")])).toEqual({
      open: "08:00",
      close: "23:00",
    });
    expect(weekBounds([])).toBeNull();
  });

  it("parses rule lines", () => {
    expect(parseRules("- Uno.\n\n* Dos.\n3) Tres.\nCuatro")).toEqual(["Uno.", "Dos.", "Tres.", "Cuatro"]);
    expect(parseRules(null)).toEqual([]);
  });

  it("names weekdays", () => {
    expect(formatWeekdays([2])).toBe("Martes");
    expect(formatWeekdays([4, 2])).toBe("Martes y jueves");
    expect(formatWeekdays(null)).toBe("Todos los días");
  });

  it("builds WhatsApp links", () => {
    expect(whatsappLink("+591 69909177", "Hola")).toBe("https://wa.me/59169909177?text=Hola");
    expect(whatsappLink(null)).toBeNull();
  });
});

describe("parseDetails", () => {
  it("splits label and value per line", async () => {
    const { parseDetails } = await import("./court");
    expect(parseDetails("Banco: BCP\nN.º de cuenta: 201-5\nSolo texto")).toEqual([
      { label: "Banco", value: "BCP" },
      { label: "N.º de cuenta", value: "201-5" },
      { label: "", value: "Solo texto" },
    ]);
  });
});
