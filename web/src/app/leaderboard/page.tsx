import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Flame, Trophy } from "lucide-react";
import { getFeed } from "@/lib/activity";
import { buildLeaderboard, type TraderRow } from "@/lib/leaderboard";
import { formatGnot, formatPct, shortAddr, timeAgo } from "@/lib/format";
import { gnowebUrl } from "@/lib/config";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState } from "@/components/states";
import { OddsDial } from "@/components/odds-dial";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Leaderboard", description: "Top traders and hottest markets on Clarity, straight from the chain." };

const RANK_STYLE = [
  "bg-warn/15 text-warn ring-1 ring-warn/40",
  "bg-ink/10 text-ink ring-1 ring-line-strong",
  "bg-no/10 text-no ring-1 ring-no/30",
] as const;

export default async function LeaderboardPage() {
  let feed;
  try { feed = await getFeed(); }
  catch (e) { return <ErrorState title="Can’t reach the network" body={e instanceof Error ? e.message : "Please try again."} retryHref="/leaderboard" />; }

  const { markets, trades } = feed;
  const board = buildLeaderboard(markets, trades);
  const volume = markets.reduce((a, m) => a + BigInt(m.yesPool) + BigInt(m.noPool), 0n);
  const nowMs = Date.now();

  return (
    <div className="space-y-10">
      <header className="max-w-2xl">
        <h1 className="text-3xl font-semibold sm:text-4xl">Leaderboard</h1>
        <p className="mt-3 text-subtle">Who is putting GNOT behind their calls, and which markets are drawing the crowd. Read straight from the realm.</p>
      </header>

      <dl className="grid max-w-xl grid-cols-3 gap-3">
        <Tile label="Markets" value={String(markets.length)} />
        <Tile label="Traders seen" value={String(board.addressesSeen)} />
        <Tile label="Staked" value={formatGnot(volume)} hint="GNOT" />
      </dl>

      {board.traders.length === 0 ? (
        <EmptyState title="No traders yet" body="The board fills in as soon as the first stakes land. Be the one at the top." action={<Button asChild><Link href="/#markets">Pick a market</Link></Button>} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <section aria-labelledby="top-traders">
            <h2 id="top-traders" className="flex items-center gap-2 text-xl font-semibold"><Trophy className="size-5 text-warn" aria-hidden /> Top traders</h2>
            <Card className="mt-4 divide-y divide-line">
              <ol>{board.traders.map((t, i) => <TraderItem key={t.address} row={t} rank={i} nowMs={nowMs} />)}</ol>
            </Card>
          </section>

          <section aria-labelledby="hottest">
            <h2 id="hottest" className="flex items-center gap-2 text-xl font-semibold"><Flame className="size-5 text-no" aria-hidden /> Hottest markets</h2>
            <Card className="mt-4 divide-y divide-line">
              <ol>
                {board.hottest.map((m, i) => (
                  <li key={m.id}>
                    <Link href={`/markets/${m.id}`} className="flex items-center gap-3 p-4 transition hover:bg-elevated/60">
                      <span className="w-5 text-sm font-semibold text-faint tabular">{i + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 text-sm font-medium">{m.title}</span>
                        <span className="mt-0.5 block text-xs text-subtle tabular">{formatGnot(BigInt(m.yesPool) + BigInt(m.noPool))} GNOT · {m.traders} {m.traders === 1 ? "trader" : "traders"}</span>
                      </span>
                      <OddsDial yesBps={m.yesBps} size={44} />
                    </Link>
                  </li>
                ))}
              </ol>
            </Card>
          </section>
        </div>
      )}

      <p className="max-w-2xl text-xs text-faint">Rankings use the most recent stakes the realm exposes for each market (up to 50 per market), so very old activity may not be counted. Every number is computed from on-chain data.</p>
    </div>
  );
}

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-line glass px-4 py-3">
      <dt className="text-xs text-faint">{label}</dt>
      <dd className="mt-1 font-[family-name:var(--font-display)] text-xl font-semibold tabular">{value}{hint && <span className="ml-1 text-xs font-normal text-subtle">{hint}</span>}</dd>
    </div>
  );
}

function TraderItem({ row, rank, nowMs }: { row: TraderRow; rank: number; nowMs: number }) {
  const total = row.yesVolume + row.noVolume;
  const yesBps = total === 0n ? 5000 : Number((row.yesVolume * 10_000n) / total);
  return (
    <li className="flex items-center gap-3 p-4">
      <span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold tabular", RANK_STYLE[rank] ?? "bg-elevated text-subtle")}>{rank + 1}</span>
      <span className="min-w-0 flex-1">
        <a href={gnowebUrl(`:user/${row.address}`)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-mono text-sm hover:text-accent">
          {shortAddr(row.address)} <ExternalLink className="size-3" aria-hidden /><span className="sr-only">(opens on gnoweb)</span>
        </a>
        <span className="mt-0.5 block text-xs text-subtle">{row.stakes} {row.stakes === 1 ? "stake" : "stakes"} · {row.markets} {row.markets === 1 ? "market" : "markets"} · {timeAgo(row.lastAt, nowMs)}</span>
      </span>
      <span className="text-right tabular">
        <span className="block text-sm font-semibold">{formatGnot(row.volume)} GNOT</span>
        <span className="block text-xs text-subtle">{formatPct(yesBps)} Yes</span>
      </span>
    </li>
  );
}
