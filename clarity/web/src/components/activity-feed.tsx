import { Activity } from "lucide-react";
import type { Trade } from "@/lib/types";
import { formatGnot, shortAddr, timeAgo } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function ActivityFeed({ trades }: { trades: Trade[] }) {
  const nowMs = Date.now();
  return (
    <Card className="p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold"><Activity className="size-4 text-accent" aria-hidden /> Recent activity</h2>
      {trades.length === 0 ? (
        <p className="mt-4 text-sm text-subtle">No trades yet. The first stake sets the odds.</p>
      ) : (
        <ul className="mt-4 divide-y divide-line">
          {trades.slice(0, 10).map((t, i) => (
            <li key={`${t.at}-${i}`} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <span className="font-mono text-xs text-subtle">{shortAddr(t.trader)}</span>
              <span className="flex items-center gap-2 tabular">
                <span className={cn("rounded-md px-1.5 py-0.5 text-xs font-semibold uppercase", t.side === "yes" ? "bg-yes/15 text-yes" : "bg-no/15 text-no")}>{t.side}</span>
                <span className="font-medium">{formatGnot(t.amount)} GNOT</span>
              </span>
              <span className="w-16 text-right text-xs text-faint">{timeAgo(t.at, nowMs)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
