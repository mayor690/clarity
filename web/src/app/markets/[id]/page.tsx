import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { getActivity, getMarket } from "@/lib/gno";
import { formatGnot, formatDateTime } from "@/lib/format";
import { StateBadge, Tag } from "@/components/ui/badge";
import { OddsBar } from "@/components/odds-bar";
import { RulesCard } from "@/components/rules-card";
import { ActivityFeed } from "@/components/activity-feed";
import { OddsChart } from "@/components/odds-chart";
import { MarketPanel } from "@/components/market-panel";
import { ShareButton } from "@/components/share-button";
import { MarketTimeline } from "@/components/market-timeline";
import { MarketCard } from "@/components/market-card";
import { getMarkets } from "@/lib/activity";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/states";
import type { Market, Trade } from "@/lib/types";

type Params = { id: string };
const parseId = (s: string): number | null => (/^\d{1,9}$/.test(s) && Number(s) > 0 ? Number(s) : null);

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const id = parseId((await params).id);
  if (!id) return { title: "Market" };
  try {
    const m = await getMarket(id);
    if (!m) return { title: "Market not found" };
    const pool = formatGnot(BigInt(m.yesPool) + BigInt(m.noPool));
    const description = `Yes ${Math.round(m.yesBps / 100)}% · ${pool} GNOT staked. Pool-share prediction market on Gno.land.`;
    return { title: m.title, description, openGraph: { title: m.title, description, type: "website" }, twitter: { card: "summary_large_image", title: m.title, description } };
  } catch {
    return { title: "Market" };
  }
}

export default async function MarketPage({ params }: { params: Promise<Params> }) {
  const id = parseId((await params).id);
  if (!id) notFound();

  let market: Market | null;
  try {
    market = await getMarket(id);
  } catch (e) {
    return <ErrorState title="Can’t reach the network" body={e instanceof Error ? e.message : "Please try again."} retryHref={`/markets/${id}`} />;
  }
  if (!market) notFound();

  const volume = BigInt(market.yesPool) + BigInt(market.noPool);
  const tradesPromise = getActivity(market.id);
  tradesPromise.catch(() => undefined); // handled where it is awaited

  return (
    <div className="space-y-6">
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-subtle transition hover:text-ink"><ArrowLeft className="size-4" aria-hidden /> All markets</Link>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card className="rise p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <StateBadge state={market.state} outcome={market.outcome} />
              {market.category && <Tag>{market.category}</Tag>}
              <span className="text-xs text-faint">#{market.id}</span>
            </div>
            <h1 className="mt-4 text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">{market.title}</h1>
            {market.description && <p className="mt-3 whitespace-pre-line text-subtle">{market.description}</p>}
            {market.note && <p className="mt-4 rounded-xl border border-line bg-elevated px-4 py-3 text-sm text-subtle"><strong className="text-ink">Creator note:</strong> {market.note}</p>}

            <div className="mt-5"><ShareButton title={market.title} /></div>

            <div className="mt-8"><OddsBar yesBps={market.yesBps} size="lg" /></div>

            <div className="mt-8 border-t border-line pt-6"><MarketTimeline market={market} /></div>

            <dl className="mt-8 grid grid-cols-2 gap-4 border-t border-line pt-6 text-sm sm:grid-cols-4 tabular">
              <Stat label="Yes pool" value={`${formatGnot(market.yesPool)} GNOT`} />
              <Stat label="No pool" value={`${formatGnot(market.noPool)} GNOT`} />
              <Stat label="Volume" value={`${formatGnot(volume)} GNOT`} />
              <Stat label="Traders" value={String(market.traders)} />
            </dl>
            <p className="mt-6 text-xs text-faint">Created {formatDateTime(market.createdAt)}</p>
          </Card>

          <Suspense fallback={<Card className="p-5"><Skeleton className="h-4 w-32" /><Skeleton className="mt-4 h-40 w-full" /></Card>}>
            <History market={market} trades={tradesPromise} />
          </Suspense>
          <RulesCard market={market} />
          <Suspense fallback={<Card className="p-5"><Skeleton className="h-4 w-32" /><Skeleton className="mt-4 h-10 w-full" /><Skeleton className="mt-2 h-10 w-full" /></Card>}>
            <Activity trades={tradesPromise} />
          </Suspense>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start"><MarketPanel market={market} /></aside>
      </div>

      <Suspense fallback={null}><MoreMarkets currentId={market.id} /></Suspense>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return <div><dt className="text-xs text-faint">{label}</dt><dd className="mt-1 font-semibold">{value}</dd></div>;
}

async function History({ market, trades }: { market: Market; trades: Promise<Trade[]> }) {
  try {
    return <OddsChart market={market} trades={await trades} />;
  } catch {
    return null; // the activity card below already reports the outage
  }
}

async function Activity({ trades }: { trades: Promise<Trade[]> }) {
  try {
    return <ActivityFeed trades={await trades} />;
  } catch {
    return <Card className="p-5 text-sm text-subtle">Activity is temporarily unavailable.</Card>;
  }
}

async function MoreMarkets({ currentId }: { currentId: number }) {
  try {
    const others = (await getMarkets()).filter((m) => m.id !== currentId);
    // Open markets with the most stakes first: the best places to go next.
    const rank = (m: Market) => (m.state === "open" ? 0 : 1);
    const pool = (m: Market) => BigInt(m.yesPool) + BigInt(m.noPool);
    const picks = others.sort((a, b) => rank(a) - rank(b) || (pool(b) > pool(a) ? 1 : pool(b) < pool(a) ? -1 : 0)).slice(0, 3);
    if (picks.length === 0) return null;
    return (
      <section aria-labelledby="more-markets" className="space-y-4 pt-4">
        <h2 id="more-markets" className="text-xl font-semibold">More markets</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{picks.map((m) => <MarketCard key={m.id} market={m} />)}</div>
      </section>
    );
  } catch {
    return null;
  }
}
