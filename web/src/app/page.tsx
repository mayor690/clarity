import { Suspense } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { getStats, listMarkets } from "@/lib/gno";
import { formatGnot } from "@/lib/format";
import { Button } from "@/components/ui/button";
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
      <section className="rise max-w-2xl">
        <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-subtle">
          <ShieldCheck className="size-3.5 text-yes" aria-hidden /> Every rule is readable on-chain
        </p>
        <h1 className="mt-5 text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
          Prediction markets,<br /><span className="text-accent">made clear.</span>
        </h1>
        <p className="mt-4 text-lg text-subtle">Back your view on Yes or No. Simple pool-share pricing, no hidden fees, and a refund guarantee if a market is never resolved.</p>
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Button asChild size="lg"><Link href="/create">Create a market <ArrowRight className="size-4" aria-hidden /></Link></Button>
          <Button asChild size="lg" variant="ghost"><Link href="/how-it-works">How it works</Link></Button>
        </div>
        <Suspense fallback={<div className="skeleton mt-8 h-5 w-64" />}><Stats /></Suspense>
      </section>

      <section aria-labelledby="markets-heading" className="space-y-6">
        <h2 id="markets-heading" className="sr-only">Markets</h2>
        <Suspense key={key} fallback={<><FilterBar filters={filters} tags={[]} /><Grid><MarketCardSkeleton /><MarketCardSkeleton /><MarketCardSkeleton /></Grid></>}>
          <Results filters={filters} />
        </Suspense>
      </section>
    </div>
  );
}

function Grid({ children }: { children: ReactNode }) {
  return <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;
}

async function Stats() {
  try {
    const s = await getStats();
    return (
      <p className="mt-8 text-sm text-subtle tabular">
        <strong className="font-semibold text-ink">{s.markets}</strong> markets · <strong className="font-semibold text-ink">{formatGnot(s.volume)} GNOT</strong> traded
      </p>
    );
  } catch {
    return null; // stats are decorative; the grid below shows the real error state
  }
}

async function Results({ filters }: { filters: Filters }) {
  let markets;
  try {
    markets = (await listMarkets(0, 100)).markets;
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
        <EmptyState title="No markets yet" body="Be the first to ask a question the world can bet on." action={<Button asChild><Link href="/create">Create the first market</Link></Button>} />
      ) : visible.length === 0 ? (
        <EmptyState title="No matches" body="Try a different search or clear the filters." action={<Button asChild variant="secondary"><Link href="/">Clear filters</Link></Button>} />
      ) : (
        <Grid>{visible.map((m, i) => (<div key={m.id} className="rise" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}><MarketCard market={m} /></div>))}</Grid>
      )}
    </>
  );
}
