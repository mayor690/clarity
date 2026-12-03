import { formatPct } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Accessible Yes/No split. Colour is never the only signal: labels + percentages are always shown. */
export function OddsBar({ yesBps, size = "md", showLabels = true }: { yesBps: number; size?: "sm" | "md" | "lg"; showLabels?: boolean }) {
  const yes = Math.min(10_000, Math.max(0, yesBps));
  const h = size === "lg" ? "h-4" : size === "md" ? "h-2.5" : "h-1.5";
  return (
    <div>
      {showLabels && (
        <div className={cn("mb-2 flex items-baseline justify-between tabular", size === "lg" ? "font-[family-name:var(--font-display)] text-3xl font-semibold" : "text-sm font-medium")}>
          <span className="text-yes">Yes {formatPct(yes)}</span>
          <span className="text-no">No {formatPct(10_000 - yes)}</span>
        </div>
      )}
      <div
        role="img"
        aria-label={`Yes ${formatPct(yes)}, No ${formatPct(10_000 - yes)}`}
        className={cn("flex w-full gap-0.5 overflow-hidden rounded-full bg-elevated", h)}
      >
        <div className="grow-x rounded-l-full bg-yes shadow-[0_0_18px_-2px_var(--yes)]" style={{ width: `${yes / 100}%` }} />
        <div className="flex-1 rounded-r-full bg-no/90" />
      </div>
    </div>
  );
}
