import Link from "next/link";
import { CirclePlus, Zap } from "lucide-react";
import { getFeed } from "@/lib/activity";
import { formatGnot, shortAddr, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Item { key: string; at: number; href: string; node: React.ReactNode }

/** Live strip of the latest stakes and new markets. Renders nothing if there is nothing real to show. */
export async function ActivityTicker() {
  let items: Item[] = [];
  try {
    const { markets, trades } = await getFeed(12);
    const nowMs = Date.now();
    const stakes = trades.slice(0, 10).map((t, i): Item => ({
      key: `t-${t.marketId}-${t.at}-${i}`, at: t.at, href: `/markets/${t.marketId}`,
      node: (
        <>
          <Zap className="size-3.5 text-accent" aria-hidden />
          <span className="font-mono text-xs text-subtle">{shortAddr(t.trader)}</span>
          <span>backed</span>
          <span className={cn("rounded px-1.5 py-0.5 text-[11px] font-semibold uppercase", t.side === "yes" ? "bg-yes/15 text-yes" : "bg-no/15 text-no")}>{t.side}</span>
          <span className="font-medium tabular">{formatGnot(t.amount)} GNOT</span>
          <span className="max-w-[16rem] truncate text-subtle">{t.title}</span>
          <span className="text-xs text-faint">{timeAgo(t.at, nowMs)}</span>
        </>
      ),
    }));
    const created = markets.slice(0, 3).map((m): Item => ({
      key: `m-${m.id}`, at: m.createdAt, href: `/markets/${m.id}`,
      node: (
        <>
          <CirclePlus className="size-3.5 text-yes" aria-hidden />
          <span>New market</span>
          <span className="max-w-[18rem] truncate font-medium">{m.title}</span>
          <span className="text-xs text-faint">{timeAgo(m.createdAt, nowMs)}</span>
        </>
      ),
    }));
    items = [...stakes, ...created].sort((a, b) => b.at - a.at).slice(0, 12);
  } catch { return null; }
  if (items.length === 0) return null;

  const row = (suffix: string, hidden: boolean) => (
    <ul className="flex shrink-0 items-center gap-3 pr-3" aria-hidden={hidden || undefined}>
      {items.map((it) => (
        <li key={it.key + suffix}>
          <Link href={it.href} tabIndex={hidden ? -1 : undefined} className="flex items-center gap-2 whitespace-nowrap rounded-full border border-line bg-surface/70 px-3.5 py-2 text-sm transition hover:border-line-strong">{it.node}</Link>
        </li>
      ))}
    </ul>
  );

  return (
    <section aria-label="Latest activity" className="marquee relative -mx-4 overflow-hidden sm:-mx-6">
      <div className="marquee-track flex w-max">{row("a", false)}{row("b", true)}</div>
      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-canvas to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-canvas to-transparent" />
    </section>
  );
}
