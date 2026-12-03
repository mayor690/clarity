import { ExternalLink, Gavel } from "lucide-react";
import type { Market } from "@/lib/types";
import { formatDateTime, shortAddr } from "@/lib/format";
import { gnowebUrl } from "@/lib/config";
import { LIMITS } from "@/lib/limits";
import { Card } from "@/components/ui/card";

/** Transparency block: who decides, when, and exactly how money moves. */
export function RulesCard({ market }: { market: Market }) {
  const voidAt = market.endTime + LIMITS.resolveGraceSec;
  return (
    <Card className="p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold"><Gavel className="size-4 text-accent" aria-hidden /> Rules, in plain language</h2>
      <ul className="mt-4 space-y-3 text-sm text-subtle">
        <li><strong className="text-ink">Trading closes</strong> {formatDateTime(market.endTime)}.</li>
        <li><strong className="text-ink">Resolver:</strong> <span className="font-mono text-xs">{shortAddr(market.resolver)}</span> alone records the outcome, after trading closes{market.resolver === market.creator ? " (the creator)" : ""}.</li>
        <li><strong className="text-ink">Payout:</strong> winners split the entire pool in proportion to their stake: <span className="font-mono text-xs">stake × total pool ÷ winning pool</span>.</li>
        <li><strong className="text-ink">Safety net:</strong> if unresolved by {formatDateTime(voidAt)}, the market becomes void and every stake is refundable in full.</li>
        <li><strong className="text-ink">No fees.</strong> The realm takes nothing and has no admin.</li>
      </ul>
      <a href={gnowebUrl(`:market/${market.id}`)} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-1.5 text-sm text-accent hover:underline">
        View this market on-chain <ExternalLink className="size-3.5" aria-hidden />
      </a>
    </Card>
  );
}
