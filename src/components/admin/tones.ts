import type { AgendaTone } from "@/lib/admin/agenda";

/** Block colors per state (CLAUDE.md): left bar + soft background + label color. */
export const BLOCK_TONES: Record<AgendaTone, { block: string; label: string; dot: string }> = {
  pending: { block: "border-state-pending bg-amber-100", label: "text-state-pending-ink", dot: "bg-state-pending" },
  confirmed: { block: "border-state-confirmed bg-green-100", label: "text-state-confirmed", dot: "bg-state-confirmed" },
  review: { block: "border-state-review bg-blue-100", label: "text-state-review-ink", dot: "bg-state-review" },
  cancelled: { block: "border-state-cancelled bg-ink-100", label: "text-state-cancelled-ink", dot: "bg-state-cancelled" },
  noshow: { block: "border-state-noshow bg-red-100", label: "text-state-noshow-ink", dot: "bg-state-noshow" },
};
