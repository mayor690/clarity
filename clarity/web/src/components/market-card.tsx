import Link from "next/link";
import { Clock, Users } from "lucide-react";
import type { Market } from "@/lib/types";
import { formatGnot, formatDateTime } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { StateBadge, Tag } from "@/components/ui/badge";
import { OddsBar } from "@/components/odds-bar";
import { Countdown } from "@/components/countdown";

export function MarketCard({ market, preview = false }: { market: Market; preview?: boolean }) {
  const volume = BigInt(market.yesPool) + BigInt(market.noPool);
  const body = (
    <Card className="group h-full p-5 transition duration-200 hover:-translate-y-0.5 hover:border-line-strong">
      <div className="flex items-center justify-between gap-2">
        <StateBadge state={market.state} outcome={market.outcome} />
        {market.category && <Tag>{market.category}</Tag>}
      </div>
      <h3 className="mt-4 line-clamp-2 min-h-12 text-lg font-semibold leading-snug tracking-tight">{market.title || "Your question appears here"}</h3>
      <div className="mt-5"><OddsBar yesBps={market.yesBps} size="md" /></div>
      <dl className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4 text-xs text-subtle tabular">
        <div><dt className="sr-only">Volume</dt><dd className="font-medium text-ink">{formatGnot(volume)} GNOT</dd><span>volume</span></div>
        <div><dt className="sr-only">Traders</dt><dd className="flex items-center gap-1 font-medium text-ink"><Users className="size-3.5" aria-hidden />{market.traders}</dd><span>traders</span></div>
        <div className="text-right">
          <dt className="sr-only">Time left</dt>
          <dd className="flex items-center justify-end gap-1 font-medium text-ink"><Clock className="size-3.5" aria-hidden />
            {market.state === "open" ? <Countdown endTime={market.endTime} /> : <span>{formatDateTime(market.endTime).split(",")[0]}</span>}
          </dd>
          <span>{market.state === "open" ? "left" : "ended"}</span>
        </div>
      </dl>
    </Card>
  );
  if (preview) return <div aria-label="Preview">{body}</div>;
  return <Link href={`/markets/${market.id}`} className="block rounded-2xl focus-visible:outline-offset-4">{body}</Link>;
}

export function MarketCardSkeleton() {
  return (
    <div className="rounded-2xl border border-line bg-surface p-5" aria-hidden>
      <div className="flex justify-between"><div className="skeleton h-6 w-20 rounded-full" /><div className="skeleton h-6 w-14 rounded-full" /></div>
      <div className="skeleton mt-4 h-5 w-5/6" /><div className="skeleton mt-2 h-5 w-2/3" />
      <div className="skeleton mt-6 h-2.5 w-full rounded-full" />
      <div className="mt-5 grid grid-cols-3 gap-3 border-t border-line pt-4"><div className="skeleton h-8" /><div className="skeleton h-8" /><div className="skeleton h-8" /></div>
    </div>
  );
}
