import Link from "next/link";
import { Clock, Users } from "lucide-react";
import type { Market } from "@/lib/types";
import { formatGnot, formatDateTime } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { StateBadge, Tag } from "@/components/ui/badge";
import { OddsBar } from "@/components/odds-bar";
import { OddsDial } from "@/components/odds-dial";
import { Countdown } from "@/components/countdown";

export function MarketCard({ market, preview = false }: { market: Market; preview?: boolean }) {
  const volume = BigInt(market.yesPool) + BigInt(market.noPool);
  const empty = volume === 0n;
  const closingSoon = !preview && market.state === "open" && market.endTime - Math.floor(Date.now() / 1000) < 86_400 && market.endTime > 0;
  const body = (
    <Card className="card-lift hairline-top group relative h-full overflow-hidden p-5">
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-44 rounded-full opacity-0 blur-3xl transition duration-500 group-hover:opacity-100" style={{ background: "color-mix(in oklab, var(--accent) 22%, transparent)" }} />
      <div className="relative flex items-center justify-between gap-2">
        <StateBadge state={market.state} outcome={market.outcome} />
        <div className="flex items-center gap-1.5">
          {closingSoon && <span className="rounded-full bg-warn/10 px-2.5 py-1 text-xs font-medium text-warn">Closing soon</span>}
          {market.category && <Tag>{market.category}</Tag>}
        </div>
      </div>
      <div className="relative mt-4 flex items-start gap-4">
        <h3 className="line-clamp-3 min-h-[3.75rem] flex-1 text-lg font-semibold leading-snug">{market.title || "Your question appears here"}</h3>
        <OddsDial yesBps={market.yesBps} size={58} />
      </div>
      <div className="relative mt-5"><OddsBar yesBps={market.yesBps} size="md" /></div>
      {empty && market.state === "open" && <p className="relative mt-3 text-xs text-subtle">No stakes yet. Be the first to take a side.</p>}
      <dl className="relative mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4 text-xs text-subtle tabular">
        <div><dt className="sr-only">Volume</dt><dd className="font-medium text-ink">{formatGnot(volume)} GNOT</dd><span>staked</span></div>
        <div><dt className="sr-only">Traders</dt><dd className="flex items-center gap-1 font-medium text-ink"><Users className="size-3.5" aria-hidden />{market.traders}</dd><span>{market.traders === 1 ? "trader" : "traders"}</span></div>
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
      <div className="mt-4 flex items-start gap-4"><div className="flex-1 space-y-2"><div className="skeleton h-5 w-5/6" /><div className="skeleton h-5 w-2/3" /></div><div className="skeleton size-[58px] rounded-full" /></div>
      <div className="skeleton mt-6 h-2.5 w-full rounded-full" />
      <div className="mt-5 grid grid-cols-3 gap-3 border-t border-line pt-4"><div className="skeleton h-8" /><div className="skeleton h-8" /><div className="skeleton h-8" /></div>
    </div>
  );
}
