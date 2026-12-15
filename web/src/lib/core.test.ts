import { describe, expect, test } from "bun:test";
import { deriveState, estimatePayout, oddsAfter } from "./odds";
import { formatGnot, parseGnot } from "./format";
import { oddsHistory } from "./history";
import { LIMITS } from "./limits";
import type { Market, Trade } from "./types";

const market = (over: Partial<Market> = {}): Market => ({
  id: 1, title: "t", description: "", category: "", note: "", creator: "g1a", resolver: "g1a",
  createdAt: 1_000, endTime: 10_000, resolvedAt: 0, yesPool: "0", noPool: "0", yesBps: 5000, traders: 0, state: "open", outcome: "none", ...over,
});

describe("payout estimate mirrors the realm formula: stake * total / winning pool", () => {
  test("the README worked example: 3 Yes vs 1 No, Yes wins, Alice gets 4", () => {
    // The estimate assumes a NEW stake lands, so test the pure formula via a zero-sized existing pool.
    const m = market({ yesPool: "0", noPool: "1000000" });
    expect(estimatePayout(m, "yes", 3_000_000n)).toBe(4_000_000n);
  });
  test("a sole backer of a side wins the whole pool", () => {
    const m = market({ yesPool: "0", noPool: "5000000" });
    expect(estimatePayout(m, "yes", 5_000_000n)).toBe(10_000_000n);
  });
  test("an empty market pays the stake back", () => {
    expect(estimatePayout(market(), "yes", 2_000_000n)).toBe(2_000_000n);
  });
  test("rounds down and never exceeds the pool", () => {
    const m = market({ yesPool: "3333333", noPool: "7777777" });
    const stake = 1_000_001n;
    const p = estimatePayout(m, "yes", stake);
    expect(p <= 3_333_333n + 7_777_777n + stake).toBe(true);
  });
});

describe("odds", () => {
  test("empty market is 50/50 and a stake moves it", () => {
    expect(oddsAfter(market(), "yes", 0n)).toBe(5000);
    expect(oddsAfter(market(), "yes", 1_000_000n)).toBe(10_000);
    expect(oddsAfter(market({ yesPool: "1000000", noPool: "1000000" }), "no", 2_000_000n)).toBe(2500);
  });
});

describe("lifecycle is derived from the clock", () => {
  const m = market();
  test("open, awaiting, void boundaries", () => {
    expect(deriveState(m, 9_999)).toBe("open");
    expect(deriveState(m, 10_000)).toBe("awaiting");
    expect(deriveState(m, 10_000 + LIMITS.resolveGraceSec - 1)).toBe("awaiting");
    expect(deriveState(m, 10_000 + LIMITS.resolveGraceSec)).toBe("void");
  });
  test("an outcome always means resolved", () => {
    expect(deriveState(market({ outcome: "yes" }), 99_999_999)).toBe("resolved");
  });
});

describe("amount parsing and formatting", () => {
  test("parses up to 6 decimals and rejects junk", () => {
    expect(parseGnot("1")).toBe(1_000_000n);
    expect(parseGnot("2.5")).toBe(2_500_000n);
    expect(parseGnot("0.000001")).toBe(1n);
    expect(parseGnot("1.1234567")).toBeNull();
    expect(parseGnot("-1")).toBeNull();
    expect(parseGnot("")).toBeNull();
    expect(parseGnot("abc")).toBeNull();
  });
  test("formats with grouping and trims zeros", () => {
    expect(formatGnot(1_234_500_000n)).toBe("1,234.5");
    expect(formatGnot("5000000")).toBe("5");
  });
});

describe("odds history is rebuilt exactly from the live pools", () => {
  const m = market({ yesPool: "5000000", noPool: "2000000" });
  const trades: Trade[] = [ // newest first, like the realm returns them
    { trader: "a", side: "yes", amount: "2000000", at: 3000 },
    { trader: "b", side: "no", amount: "2000000", at: 2000 },
    { trader: "c", side: "yes", amount: "3000000", at: 1500 },
  ];
  test("complete history starts at 50/50 on creation", () => {
    const { points, complete } = oddsHistory(m, trades, 4000);
    expect(complete).toBe(true);
    expect(points.map((p) => p.yesBps)).toEqual([5000, 10_000, 6000, 7142, 7142]);
  });
  test("truncated history is flagged and starts at the oldest known state", () => {
    const { complete, points } = oddsHistory(m, trades.slice(0, 2), 4000);
    expect(complete).toBe(false);
    expect(points[0]!.yesBps).toBe(10_000);
  });
  test("no trades is a flat 50/50 line", () => {
    const { points } = oddsHistory(market(), [], 4000);
    expect(points.map((p) => p.yesBps)).toEqual([5000, 5000]);
  });
});
