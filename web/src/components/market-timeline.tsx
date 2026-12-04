"use client";

import { Check, X } from "lucide-react";
import type { Market } from "@/lib/types";
import { deriveState } from "@/lib/odds";
import { LIMITS } from "@/lib/limits";
import { useNowSec } from "@/components/countdown";
import { cn } from "@/lib/utils";

const day = (unix: number) => new Date(unix * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric" });

type NodeState = "done" | "current" | "todo" | "void";

/** Where the market is in its life: opened, trading, outcome, payouts. Derived from the clock, like the realm. */
export function MarketTimeline({ market }: { market: Market }) {
  const now = useNowSec(30_000);
  const state = now === null ? market.state : deriveState(market, now);
  const voidAt = market.endTime + LIMITS.resolveGraceSec;
  const settled = state === "resolved" || state === "void";

  const steps: { label: string; sub: string; s: NodeState }[] = [
    { label: "Opened", sub: now === null ? "" : day(market.createdAt), s: "done" },
    { label: state === "open" ? "Trading" : "Trading closed", sub: now === null ? "" : (state === "open" ? `ends ${day(market.endTime)}` : day(market.endTime)), s: state === "open" ? "current" : "done" },
    {
      label: state === "void" ? "Never resolved" : state === "resolved" ? `Resolved ${market.outcome.toUpperCase()}` : "Outcome",
      sub: now === null ? "" : state === "resolved" ? day(market.resolvedAt || market.endTime) : state === "void" ? day(voidAt) : `by ${day(voidAt)}`,
      s: state === "void" ? "void" : state === "resolved" ? "done" : state === "awaiting" ? "current" : "todo",
    },
    { label: state === "void" ? "Refunds" : "Payouts", sub: settled ? "open now" : "after outcome", s: settled ? "current" : "todo" },
  ];

  return (
    <ol aria-label="Market timeline" className="grid grid-cols-4 gap-2">
      {steps.map((st, i) => (
        <li key={i} className="relative flex flex-col items-center text-center">
          {i > 0 && <span aria-hidden className={cn("absolute right-1/2 top-3 h-0.5 w-full", steps[i - 1]!.s === "done" || steps[i - 1]!.s === "void" ? "bg-gradient-to-r from-accent to-accent/60" : "bg-line-strong")} />}
          <span className={cn(
            "relative z-10 grid size-6 place-items-center rounded-full border-2 text-[10px] font-semibold transition",
            st.s === "done" && "border-accent bg-accent text-accent-ink",
            st.s === "current" && "border-accent bg-canvas text-accent",
            st.s === "todo" && "border-line-strong bg-canvas text-faint",
            st.s === "void" && "border-faint bg-elevated text-subtle",
          )}>
            {st.s === "done" ? <Check className="size-3.5" aria-hidden /> : st.s === "void" ? <X className="size-3.5" aria-hidden /> : st.s === "current" ? <span className="size-2 animate-pulse rounded-full bg-accent" aria-hidden /> : i + 1}
          </span>
          <span className={cn("mt-2 text-xs font-medium", st.s === "todo" ? "text-faint" : "text-ink")}>{st.label}</span>
          <span className="min-h-4 text-[11px] text-subtle tabular">{st.sub}</span>
        </li>
      ))}
    </ol>
  );
}
