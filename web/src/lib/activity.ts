import "server-only";
import { cache } from "react";
import { getActivity, listMarkets } from "./gno";
import type { Market, Trade } from "./types";

export interface FeedTrade extends Trade { marketId: number; title: string }

/** Markets, newest first. Memoised per request so the ticker, grid and leaderboard share one RPC call. */
export const getMarkets = cache(async (): Promise<Market[]> => (await listMarkets(0, 100)).markets);

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i] as T);
    }
  }));
  return out;
}

/**
 * Recent stakes across the newest markets that have any trades, newest first.
 * The realm keeps the latest 50 trades per market, so this is "recent activity", not all-time history.
 */
export const getFeed = cache(async (maxMarkets = 40): Promise<{ markets: Market[]; trades: FeedTrade[] }> => {
  const markets = await getMarkets();
  const active = markets.filter((m) => m.traders > 0).slice(0, maxMarkets);
  const perMarket = await mapLimit(active, 8, async (m) => {
    try { return (await getActivity(m.id)).map((t): FeedTrade => ({ ...t, marketId: m.id, title: m.title })); }
    catch { return [] as FeedTrade[]; }
  });
  return { markets, trades: perMarket.flat().sort((a, b) => b.at - a.at) };
});
