import type { BadgeTone, StatusBadge as Badge } from "@/lib/booking/status";
import { cn } from "@/lib/utils";

const TONES: Record<BadgeTone, string> = {
  pending: "bg-amber-100 text-state-pending-ink",
  confirmed: "bg-green-100 text-state-confirmed",
  review: "bg-blue-100 text-state-review-ink",
  cancelled: "bg-ink-100 text-state-cancelled-ink",
  noshow: "bg-red-100 text-state-noshow-ink",
};

const DOTS: Record<BadgeTone, string> = {
  pending: "bg-state-pending",
  confirmed: "bg-state-confirmed",
  review: "bg-state-review",
  cancelled: "bg-state-cancelled",
  noshow: "bg-state-noshow",
};

/** Booking status pill (Figma · Badge). */
export function StatusBadge({ badge }: { badge: Badge }) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 font-display text-xs leading-[1.2] not-italic",
        TONES[badge.tone],
      )}
    >
      <span className={cn("size-1.5 rounded-full", DOTS[badge.tone])} aria-hidden />
      {badge.label}
    </span>
  );
}
