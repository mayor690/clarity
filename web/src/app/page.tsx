import { Suspense } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Coins, Scale, ShieldCheck, Target } from "lucide-react";
import { getStats } from "@/lib/gno";
import { getMarkets } from "@/lib/activity";
import { formatGnot } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { HeroArt } from "@/components/hero-art";
import { BrandLoader } from "@/components/brand-loader";
import { ActivityTicker } from "@/components/activity-ticker";
import { FilterBar, type Filters } from "@/components/filter-bar";
import { MarketCard, MarketCardSkeleton } from "@/components/market-card";
import { EmptyState, ErrorState } from "@/components/states";

type SP = { q?: string; state?: string; tag?: string; sort?: string };

export default async function HomePage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const filters: Filters = { q: (sp.q ?? "").slice(0, 80), state: sp.state ?? "", tag: sp.tag ?? "", sort: ["volume", "ending"].includes(sp.sort ?? "") ? (sp.sort as string) : "" };
  const key = JSON.stringify(filters);

  return (
    <div className="space-y-12">
      <section className="rise relative grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-line glass px-3 py-1 text-xs font-medium text-subtle">
            <ShieldCheck className="size-3.5 text-yes" aria-hidden /> Every rule is readable on-chain
          </p>
          <h1 className="mt-5 text-wrap text-[clamp(2rem,9.4vw,3.75rem)] font-semibold leading-[1.04]">
            Call it.<br /><span className="text-gradient">Own the outcome.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base text-subtle [text-wrap:wrap] sm:text-lg">
            Back Yes or No on any question. Winners split the whole pool. No fees, no admin, and if a market is never resolved, everyone gets their stake back.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button asChild size="lg"><Link href="#markets">Explore markets <ArrowRight className="size-4" aria-hidden /></Link></Button>
            <Button asChild size="lg" variant="ghost"><Link href="/create">Create a market</Link></Button>
          </div>
          <Suspense fallback={<StatTilesSkeleton />}><StatTiles /></Suspense>
        </div>
        <div className="relative mx-auto hidden w-full max-w-md lg:block"><HeroArt className="float w-full" /></div>
      </section>

      <Suspense fallback={<div className="skeleton h-11 rounded-full" aria-hidden />}><ActivityTicker /></Suspense>

      <section aria-label="How a market works" className="grid gap-3 sm:grid-cols-3">
        {STEPS.map(({ Icon, title, body }, i) => (
          <div key={title} className="rise hairline-top rounded-2xl border border-line bg-surface p-5" style={{ animationDelay: `${i * 70}ms` }}>
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-xl bg-accent/10 text-accent"><Icon className="size-[18px]" aria-hidden /></span>
              <span className="text-xs font-medium uppercase tracking-widest text-faint">Step {i + 1}</span>
            </div>
            <h3 className="mt-4 text-base font-semibold">{title}</h3>
            <p className="mt-1.5 text-sm text-subtle">{body}</p>
          </div>
        ))}
      </section>

      <section id="markets" aria-labelledby="markets-heading" className="scroll-mt-24 space-y-6">
        <h2 id="markets-heading" className="text-2xl font-semibold">Live markets</h2>
        <Suspense key={key} fallback={<><BrandLoader label="Loading live markets…" /><FilterBar filters={filters} tags={[]} /><Grid><MarketCardSkeleton /><MarketCardSkeleton /><MarketCardSkeleton /></Grid></>}>
          <Results filters={filters} />
        </Suspense>
      </section>
    </div>
  );
}

function Grid({ children }: { children: ReactNode }) {
  return <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;
}

const STEPS = [
  { Icon: Target, title: "Pick a side", body: "Stake GNOT on Yes or No. The odds are simply each side's share of the pool." },
  { Icon: Scale, title: "One shared pool", body: "Every stake goes into one pot. No curve, no fees, nobody in the middle." },
  { Icon: Coins, title: "Winners split it all", body: "The named resolver records the outcome. Winners claim in proportion to their stake." },
] as const;

function StatTile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="hairline-top rounded-2xl border border-line glass px-4 py-3">
      <dt className="text-xs text-faint">{label}</dt>
      <dd className="mt-1 font-[family-name:var(--font-display)] text-xl font-semibold tabular">{value}{hint && <span className="ml-1 text-xs font-normal text-subtle">{hint}</span>}</dd>
    </div>
  );
}

function StatTilesSkeleton() {
  return <div className="mt-10 grid max-w-xl grid-cols-3 gap-3" aria-hidden>{[0, 1, 2].map((i) => <div key={i} className="skeleton h-[68px] rounded-2xl" />)}</div>;
}

async function StatTiles() {
  let markets = "—";
  let volume = "—";
  try {
    const s = await getStats();
    markets = String(s.markets);
    volume = formatGnot(s.volume);
  } catch { /* the grid below shows the real error state */ }
  return (
    <dl className="mt-10 grid max-w-xl grid-cols-3 gap-3">
      <StatTile label="Markets" value={markets} />
      <StatTile label="Staked" value={volume} hint="GNOT" />
      <StatTile label="Fees" value="0%" />
    </dl>
  );
}

async function Results({ filters }: { filters: Filters }) {
  let markets;
  try {
    markets = await getMarkets();
  } catch (e) {
    return <ErrorState title="Can’t reach the network" body={e instanceof Error ? e.message : "Please try again in a moment."} retryHref="/" />;
  }

  const tags = [...new Set(markets.map((m) => m.category).filter(Boolean))].slice(0, 8);
  const q = filters.q.toLowerCase();
  const visible = markets.filter((m) => {
    if (filters.state === "resolved" ? !(m.state === "resolved" || m.state === "void") : filters.state && m.state !== filters.state) return false;
    if (filters.tag && m.category !== filters.tag) return false;
    return !q || m.title.toLowerCase().includes(q) || m.description.toLowerCase().includes(q);
  });

  const volume = (m: (typeof markets)[number]) => BigInt(m.yesPool) + BigInt(m.noPool);
  if (filters.sort === "volume") visible.sort((a, b) => (volume(b) > volume(a) ? 1 : volume(b) < volume(a) ? -1 : 0));
  if (filters.sort === "ending") {
    // Open markets first, soonest deadline first; settled ones sink to the bottom.
    const rank = (m: (typeof markets)[number]) => (m.state === "open" ? 0 : m.state === "awaiting" ? 1 : 2);
    visible.sort((a, b) => rank(a) - rank(b) || (rank(a) === 0 ? a.endTime - b.endTime : b.endTime - a.endTime));
  }

  return (
    <>
      <FilterBar filters={filters} tags={tags} />
      {markets.length === 0 ? (
        <EmptyState title="The floor is open" body="No markets yet. Ask the first question the world can back with a stake." action={<Button asChild><Link href="/create">Create the first market</Link></Button>} />
      ) : visible.length === 0 ? (
        <EmptyState title="Nothing matches that" body="Try a different search, or clear the filters to see every market." action={<Button asChild variant="secondary"><Link href="/">Clear filters</Link></Button>} />
      ) : (
        <Grid>{visible.map((m, i) => (<div key={m.id} className="rise" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}><MarketCard market={m} /></div>))}</Grid>
      )}
    </>
  );
}
