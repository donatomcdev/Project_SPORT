/** A 30-minute block as returned by get_availability. */
export type Slot = {
  start: string; // ISO instant (UTC)
  end: string; // ISO instant (UTC)
  isAvailable: boolean;
};

export type DurationOptions = {
  /** Minimum booking length in minutes (settings.min_booking_minutes, RN-02). */
  minMinutes?: number;
  /** Length of one block in minutes (settings.slot_minutes). */
  slotMinutes?: number;
};

/**
 * Valid durations (in minutes) for a booking that starts at `slots[startIndex]`.
 *
 * A duration is valid when every block it covers is free and the blocks are
 * consecutive: each one starts exactly where the previous one ends. A pause
 * between two opening ranges (e.g. 12:30 → 19:00) or the closing time breaks
 * the chain, so a booking never crosses it (RN-03). Durations are multiples of
 * the block length and at least `minMinutes` long (RN-02).
 *
 * The slots must be sorted by start time. This only filters options for the
 * UI: the database still validates the booking when it is created.
 */
export function validDurations(
  slots: readonly Slot[],
  startIndex: number,
  { minMinutes = 60, slotMinutes = 30 }: DurationOptions = {},
): number[] {
  const first = slots[startIndex];
  if (!first || !first.isAvailable) return [];

  const durations: number[] = [];
  let blocks = 1;
  let previous = first;

  for (let i = startIndex; i < slots.length; i++) {
    const slot = slots[i];
    if (i > startIndex) {
      const contiguous = Date.parse(slot.start) === Date.parse(previous.end);
      if (!slot.isAvailable || !contiguous) break;
      blocks++;
      previous = slot;
    }
    const minutes = blocks * slotMinutes;
    if (minutes >= minMinutes) durations.push(minutes);
  }

  return durations;
}

/** End instant (ISO) of a booking that starts at `start` and lasts `minutes`. */
export function bookingEnd(start: string, minutes: number): string {
  return new Date(Date.parse(start) + minutes * 60_000).toISOString();
}

/** Human label for a duration: 60 → "1 h", 90 → "1 h 30", 30 → "30 min". */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, "0")}`;
}

/** True when a slot can start a booking (it has at least one valid duration). */
export function canStartAt(
  slots: readonly Slot[],
  index: number,
  options?: DurationOptions,
): boolean {
  return validDurations(slots, index, options).length > 0;
}
