"use client";

import { useEffect } from "react";

/** Scrolls the element with this id into view once, when the page opens. */
export function ScrollIntoView({ targetId }: { targetId: string }) {
  useEffect(() => {
    document.getElementById(targetId)?.scrollIntoView({ block: "start" });
  }, [targetId]);
  return null;
}
