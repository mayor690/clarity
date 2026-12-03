import type { MarketState, Outcome } from "@/lib/types";
import { cn } from "@/lib/utils";

const STYLES: Record<MarketState, { label: string; dot: string; text: string }> = {
  open: { label: "Open", dot: "bg-yes", text: "text-yes" },
  awaiting: { label: "Awaiting resolution", dot: "bg-warn", text: "text-warn" },
  resolved: { label: "Resolved", dot: "bg-accent", text: "text-accent" },
  void: { label: "Void · refunds open", dot: "bg-faint", text: "text-subtle" },
};

export function StateBadge({ state, outcome }: { state: MarketState; outcome?: Outcome }) {
  const s = STYLES[state];
  const label = state === "resolved" && outcome && outcome !== "none" ? `Resolved: ${outcome.toUpperCase()}` : s.label;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border border-line bg-elevated px-2.5 py-1 text-xs font-medium", s.text)}>
      <span className={cn("size-1.5 rounded-full", s.dot, state === "open" && "animate-pulse")} aria-hidden />
      {label}
    </span>
  );
}

export function Tag({ children }: { children: string }) {
  return <span className="rounded-full bg-elevated px-2.5 py-1 text-xs capitalize text-subtle">{children}</span>;
}
