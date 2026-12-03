"use client";

import { useEffect, useState } from "react";
import { formatRemaining } from "@/lib/format";

/** Current unix seconds, ticking every `intervalMs`. Starts null so SSR and first client render match. */
export function useNowSec(intervalMs = 1000): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Math.floor(Date.now() / 1000));
    const id = setInterval(() => setNow(Math.floor(Date.now() / 1000)), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export function Countdown({ endTime, className }: { endTime: number; className?: string }) {
  const now = useNowSec();
  if (now === null) return <span className={className}>—</span>;
  const left = endTime - now;
  return <span className={`tabular ${className ?? ""}`}>{left > 0 ? formatRemaining(left) : "Ended"}</span>;
}
