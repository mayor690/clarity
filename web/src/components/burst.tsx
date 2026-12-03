"use client";

import { useMemo } from "react";

const COLORS = ["var(--yes)", "var(--accent)", "var(--warn)", "var(--no)", "var(--ink)"];

/**
 * One-shot celebration. Mount it (or change `burstKey`) after a confirmed action: particles fly out of its
 * parent's centre. The parent must be `relative`. Pure CSS, respects reduced motion, ignores pointer events.
 */
export function Burst({ burstKey, count = 26 }: { burstKey: number; count?: number }) {
  const parts = useMemo(
    () => Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.21;
      const dist = 70 + ((i * 37) % 70);
      return {
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist - 24,
        r: ((i * 53) % 360) - 180,
        size: 5 + (i % 4) * 1.5,
        color: COLORS[i % COLORS.length]!,
        delay: (i % 5) * 18,
        round: i % 2 === 0,
      };
    }),
    [count],
  );
  if (burstKey === 0) return null;
  return (
    <div key={burstKey} aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 z-20 size-0">
      {parts.map((p, i) => (
        <span
          key={i}
          className="burst-part absolute"
          style={{
            width: p.size, height: p.size, background: p.color, borderRadius: p.round ? 9999 : 2, animationDelay: `${p.delay}ms`,
            ["--dx" as string]: `${p.dx}px`, ["--dy" as string]: `${p.dy}px`, ["--r" as string]: `${p.r}deg`,
          }}
        />
      ))}
    </div>
  );
}
