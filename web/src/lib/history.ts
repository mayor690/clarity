import type { Market, Trade } from "./types";

export interface OddsPoint { t: number; yesBps: number }

const bpsOf = (yes: bigint, no: bigint): number => {
  const total = yes + no;
  return total === 0n ? 5000 : Number((yes * 10_000n) / total);
};

/**
 * Rebuilds how the implied Yes probability moved, from the market's current pools and its recent trades
 * (newest first, as the realm returns them). Walking backwards from the live pools keeps every point exact even when
 * the realm only keeps the latest trades: `complete` is false in that case and the chart starts at the oldest known trade.
 */
export function oddsHistory(market: Market, trades: Trade[], nowSec: number): { points: OddsPoint[]; complete: boolean } {
  let yes = BigInt(market.yesPool);
  let no = BigInt(market.noPool);
  const afterTrade: OddsPoint[] = [];
  for (const tr of trades) {
    afterTrade.push({ t: tr.at, yesBps: bpsOf(yes, no) });
    const amt = BigInt(tr.amount);
    if (tr.side === "yes") yes -= amt; else no -= amt;
  }
  afterTrade.reverse(); // oldest first
  const complete = yes + no === 0n;
  const oldest = afterTrade[0];
  const start: OddsPoint = complete || !oldest
    ? { t: market.createdAt, yesBps: 5000 }
    : { t: oldest.t, yesBps: bpsOf(yes, no) };
  const last = afterTrade[afterTrade.length - 1];
  const endT = Math.max(last?.t ?? start.t, market.state === "open" ? nowSec : Math.min(nowSec, market.endTime));
  const points = [start, ...afterTrade, { t: endT, yesBps: last?.yesBps ?? 5000 }];
  return { points, complete };
}
