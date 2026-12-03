import { formatPct } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Donut showing the implied Yes probability. Colour is never the only signal: the percentage is printed inside. */
export function OddsDial({ yesBps, size = 64, className }: { yesBps: number; size?: number; className?: string }) {
  const yes = Math.min(10_000, Math.max(0, yesBps)) / 10_000;
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }} role="img" aria-label={`Yes ${formatPct(yes * 10_000)}, No ${formatPct(10_000 - yes * 10_000)}`}>
      <svg viewBox="0 0 64 64" className="size-full -rotate-90" aria-hidden>
        <circle cx="32" cy="32" r={r} fill="none" stroke="var(--no)" strokeOpacity="0.85" strokeWidth="6" />
        <circle
          className="dial-arc" cx="32" cy="32" r={r} fill="none" stroke="var(--yes)" strokeWidth="6" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - yes)} style={{ ["--c" as string]: c }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center leading-none">
        <span className="font-[family-name:var(--font-display)] text-[15px] font-semibold tabular" style={{ fontSize: size * 0.24 }}>{Math.round(yes * 100)}<span className="text-[0.6em] text-subtle">%</span></span>
      </div>
    </div>
  );
}
