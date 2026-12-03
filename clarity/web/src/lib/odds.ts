import type { Market, MarketState, Side } from "./types";
import { LIMITS } from "./limits";

/**
 * Estimated payout if `side` wins, assuming the market stays as it is right
 * after this stake lands. Mirrors the realm: stake * totalPool / winningPool.
 */
export function estimatePayout(market: Market, side: Side, stake: bigint): bigint {
  const yes = BigInt(market.yesPool);
  const no = BigInt(market.noPool);
  const winPool = (side === "yes" ? yes : no) + stake;
  const total = yes + no + stake;
  return winPool === 0n ? 0n : (stake * total) / winPool;
}

/** New implied Yes probability (bps) after adding `stake` to `side`. */
export function oddsAfter(market: Market, side: Side, stake: bigint): number {
  const yes = BigInt(market.yesPool) + (side === "yes" ? stake : 0n);
  const no = BigInt(market.noPool) + (side === "no" ? stake : 0n);
  const total = yes + no;
  return total === 0n ? 5000 : Number((yes * 10_000n) / total);
}

/** Lifecycle phase from the clock, mirroring Market.State() in the realm. */
export function deriveState(market: Market, nowSec: number): MarketState {
  if (market.outcome !== "none") return "resolved";
  if (nowSec < market.endTime) return "open";
  if (nowSec < market.endTime + LIMITS.resolveGraceSec) return "awaiting";
  return "void";
}
