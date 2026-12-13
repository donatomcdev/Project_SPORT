"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";

import type { DayOption } from "@/lib/booking/days";
import { cn } from "@/lib/utils";

const arrowClass =
  "flex size-11 items-center justify-center rounded-full border-[1.5px] border-ink-200 bg-white text-ink-900 transition-colors hover:bg-ink-100";

/** C1 · Reservar: month label, prev/next day and a swipeable strip of days (RF-05). */
export function DayStrip({
  days,
  selectedKey,
  monthLabel,
}: {
  days: DayOption[];
  selectedKey: string;
  monthLabel: string;
}) {
  const selectedRef = useRef<HTMLAnchorElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const index = days.findIndex((d) => d.key === selectedKey);
  const prev = days[index - 1];
  const next = days[index + 1];

  useEffect(() => {
    // Center the selected day inside the strip only (scrollIntoView would also scroll the page).
    const list = listRef.current;
    const item = selectedRef.current;
    if (!list || !item) return;
    list.scrollTo({ left: item.offsetLeft - list.clientWidth / 2 + item.clientWidth / 2, behavior: "smooth" });
  }, [selectedKey]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between px-4">
        <p className="text-base leading-[1.35] font-semibold text-ink-900">{monthLabel}</p>
        <div className="flex gap-2">
          {prev ? (
            <Link href={`?dia=${prev.key}`} scroll={false} replace className={arrowClass} aria-label="Día anterior">
              <ChevronLeft className="size-5" aria-hidden />
            </Link>
          ) : (
            <span className={cn(arrowClass, "text-ink-300")} aria-hidden>
              <ChevronLeft className="size-5" />
            </span>
          )}
          {next ? (
            <Link href={`?dia=${next.key}`} scroll={false} replace className={arrowClass} aria-label="Día siguiente">
              <ChevronRight className="size-5" aria-hidden />
            </Link>
          ) : (
            <span className={cn(arrowClass, "text-ink-300")} aria-hidden>
              <ChevronRight className="size-5" />
            </span>
          )}
        </div>
      </div>
      <ul
        ref={listRef}
        className="relative flex snap-x gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        aria-label="Elige el día"
      >
        {days.map((day) => {
          const selected = day.key === selectedKey;
          return (
            <li key={day.key} className="snap-start">
              <Link
                ref={selected ? selectedRef : undefined}
                href={`?dia=${day.key}`}
                scroll={false}
                replace
                aria-current={selected ? "date" : undefined}
                aria-label={`${day.isToday ? "Hoy, " : ""}${day.weekdayShort} ${day.dayNumber}${day.isClosed ? ", cerrado" : ""}`}
                className={cn(
                  "flex h-[76px] w-14 flex-col items-center justify-center gap-0.5 rounded-2xl border-[1.5px] transition-colors",
                  selected
                    ? "border-pitch-900 bg-pitch-900 text-white"
                    : day.isToday
                      ? "border-green-700 bg-white text-ink-900"
                      : "border-ink-200 bg-white text-ink-900 hover:border-ink-300",
                  day.isClosed && !selected && "bg-ink-100 text-ink-300",
                )}
              >
                <span
                  className={cn(
                    "font-display text-[13px] leading-none not-italic",
                    selected ? "text-green-100" : day.isClosed ? "text-ink-300" : "text-ink-500",
                  )}
                >
                  {day.weekdayShort}
                </span>
                <span className="font-display text-2xl leading-none">{day.dayNumber}</span>
                {day.isToday && (
                  <span className={cn("size-1.5 rounded-full", selected ? "bg-fire-yellow" : "bg-green-700")} />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
