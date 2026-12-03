import type { Market } from "./types";
import type { FeedTrade } from "./activity";

export interface TraderRow {
  address: string;
  volume: bigint;
  yesVolume: bigint;
  noVolume: bigint;
  stakes: number;
  markets: number;
  lastAt: number;
}

export interface Leaderboard {
  traders: TraderRow[];
  addressesSeen: number;
  hottest: Market[];
}

/** Ranks traders by GNOT staked across the recent trades the realm exposes, and markets by pool size. */
export function buildLeaderboard(markets: Market[], trades: FeedTrade[]): Leaderboard {
  const byAddr = new Map<string, TraderRow & { seen: Set<number> }>();
  for (const t of trades) {
    const row = byAddr.get(t.trader) ?? { address: t.trader, volume: 0n, yesVolume: 0n, noVolume: 0n, stakes: 0, markets: 0, lastAt: 0, seen: new Set<number>() };
    const amt = BigInt(t.amount);
    row.volume += amt;
    if (t.side === "yes") row.yesVolume += amt; else row.noVolume += amt;
    row.stakes += 1;
    row.seen.add(t.marketId);
    row.markets = row.seen.size;
    row.lastAt = Math.max(row.lastAt, t.at);
    byAddr.set(t.trader, row);
  }
  const traders = [...byAddr.values()].sort((a, b) => (b.volume > a.volume ? 1 : b.volume < a.volume ? -1 : b.stakes - a.stakes));
  const pool = (m: Market) => BigInt(m.yesPool) + BigInt(m.noPool);
  const hottest = markets.filter((m) => pool(m) > 0n).sort((a, b) => (pool(b) > pool(a) ? 1 : pool(b) < pool(a) ? -1 : b.traders - a.traders)).slice(0, 5);
  return { traders: traders.slice(0, 10).map(({ seen: _seen, ...r }) => r), addressesSeen: byAddr.size, hottest };
}
