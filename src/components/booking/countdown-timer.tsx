"use client";

import { Timer } from "lucide-react";
import { useEffect, useState } from "react";

import { formatCountdown } from "@/lib/booking/status";

/**
 * C2 · CountdownTimer: time left to pay (expires_at). `serverNowMs` avoids a
 * hydration mismatch and corrects a wrong clock on the phone.
 */
export function CountdownTimer({
  expiresAt,
  totalMinutes,
  serverNowMs,
  onExpire,
}: {
  expiresAt: string;
  totalMinutes: number;
  serverNowMs: number;
  onExpire?: () => void;
}) {
  const deadline = Date.parse(expiresAt);
  const [remaining, setRemaining] = useState(deadline - serverNowMs);

  useEffect(() => {
    const skew = Date.now() - serverNowMs; // phone clock minus server clock
    const tick = () => {
      const left = deadline - (Date.now() - skew);
      setRemaining(left);
      if (left <= 0) {
        clearInterval(id);
        onExpire?.();
      }
    };
    const id = setInterval(tick, 1000);
    tick();
    return () => clearInterval(id);
  }, [deadline, serverNowMs, onExpire]);

  const progress = Math.max(0, Math.min(1, remaining / (totalMinutes * 60_000)));

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-pitch-900 p-[18px]" role="timer" aria-live="off">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <p className="text-sm leading-[1.35] font-semibold text-white">Tu horario está apartado</p>
          <p className="text-xs leading-[1.4] text-green-100">Paga antes de que se libere</p>
        </div>
        <p className="flex items-center gap-1.5">
          <Timer className="size-[22px] text-fire-yellow" aria-hidden />
          <span className="font-display text-[32px] leading-none text-fire-yellow tabular-nums" aria-label="Tiempo restante">
            {formatCountdown(remaining)}
          </span>
        </p>
      </div>
      <div className="h-1.5 overflow-hidden rounded bg-pitch-800">
        <div className="h-full rounded bg-fire-yellow transition-[width] duration-1000 ease-linear" style={{ width: `${progress * 100}%` }} />
      </div>
    </div>
  );
}
