# Clarity realm v2: design spec

Status: **proposal, not implemented.** This is a written design for the next version of the realm, meant to be implemented in Gno by the team (or a Gno developer) and reviewed before any deployment. It contains no contract code on purpose.

The current realm (`gno/r/clarity`) is deliberately small and its package path is permanent, so v2 ships as a **new realm path** and the frontend reads both (see "Rollout").

## 1. Goals and non-goals

Goals
1. Give traders recourse when a resolver is wrong, without adding an admin or fees.
2. Make resolver trust visible *before* anyone stakes.
3. Make trader rankings complete (all-time), not limited to the last 50 stakes per market.
4. Keep what makes Clarity easy to audit: no admin, no fees, solvency by construction, the refund guarantee.

Non-goals: an automated oracle, order books or AMM pricing, multi-outcome markets, token launches.

## 2. What exists today (v1)

- Lifecycle derived from the clock: open, awaiting (resolver only), resolved, void (after 7 days with no outcome).
- One resolver per market, chosen at creation, final once they call `Resolve`.
- Pool-share payout: `stake x total pool / winning pool`, rounded down. Refunds for void markets and for "nobody backed the winner".
- Read views return JSON. Each market keeps its last 50 trades. There is no per-address aggregate.

The limits v2 addresses: a dishonest or mistaken resolver cannot be challenged, resolver history is invisible on-chain, and rankings only see recent trades.

## 3. Feature A: dispute window

### 3.1 Behavior

Resolution becomes a *proposal* that can be challenged before it is final.

| State | Meaning | Who acts |
|---|---|---|
| open | Trading | Traders |
| awaiting | Trading closed, no proposal yet | Resolver proposes |
| proposed | Outcome proposed, dispute window running | Anyone with a position may challenge; anyone may finalize after the window |
| challenged | A bond was posted against the proposal | Arbiter decides, or the market voids on timeout |
| resolved | Final outcome, payouts open | Winners claim |
| void | No final outcome, refunds open | Everyone claims a refund |

Timeline rules
- The resolver has the existing 7-day grace period to *propose*. If they do not, the market voids as it does today.
- A proposal opens a **dispute window** (default 24 hours, chosen by the creator at market creation within 6 hours to 7 days, shown on the market page).
- No challenge in the window: anyone may call finalize, and payouts open.
- One challenge per market. The challenger must hold a position in the market and attach a **bond** (see 3.2).
- A challenged market goes to the **arbiter** if the creator named one at creation. The arbiter has 72 hours to decide. If there is no arbiter, or the arbiter does not decide in time, the market **voids and everyone is refunded**. Refund-by-default keeps the existing guarantee as the safe fallback.

Bond outcomes
- Arbiter overturns the resolver: the challenger's bond is returned.
- Arbiter upholds the resolver: the bond is forfeited into the market's winning side pool (a small, fair deterrent against spam challenges).
- Void: the bond is returned to the challenger.

### 3.2 Bond sizing

`bond = max(MinBond, pool / 20)` (5% of the pool, with a floor of 5 GNOT), fixed when the proposal is made so it cannot move mid-dispute. The bond is held in its own accounting field, never mixed with the stake pools.

### 3.3 New and changed entrypoints

| Function | Caller | Notes |
|---|---|---|
| `CreateMarket(..., disputeHours, arbiter)` | Anyone | Two new optional arguments. Arbiter may be empty. |
| `Propose(id, yes)` | Resolver, awaiting only | Replaces `Resolve`. Records time, outcome and the bond amount. |
| `Challenge(id)` | Position holder, proposed only | Attaches the bond in `ugnot`. First valid challenge wins the slot. |
| `Decide(id, yes)` | Arbiter, challenged only | Final. Sets the outcome and settles the bond. |
| `Finalize(id)` | Anyone | After the window with no challenge. |
| `Claim(id)` | Trader | Unchanged, but only after resolved or void. |

Events: `Proposed`, `Challenged`, `Decided`, `Finalized`, plus the existing ones.

### 3.4 Invariants (to be tested)

1. No payout before `resolved` or `void`.
2. Sum of all payouts and refunds for a market is at most the sum of its stakes; the bond is accounted separately and always returned or forfeited exactly once.
3. A market can leave `challenged` only through `Decide` or timeout-void.
4. A resolver cannot challenge their own proposal for gain: the challenger's bond is refunded only if the outcome is overturned or the market voids.
5. All time rules use the chain clock and are derived, never stored, as in v1.

### 3.5 Risks

| Risk | Mitigation |
|---|---|
| Whale challenges every market to delay payouts | Bond scales with the pool and is forfeited if the arbiter upholds; delay is bounded (window + 72 hours) |
| Arbiter collusion or absence | Arbiter is visible before staking; absence voids the market with refunds |
| Resolver proposes at the last second | The grace period applies to proposing only; the window runs after it and is not cut by the void deadline |
| Griefing by a tiny position holder | Challenge requires a position and a pool-sized bond |

## 4. Feature B: resolver reputation

### 4.1 What is recorded, per resolver address

| Field | How it updates |
|---|---|
| Markets assigned | On market creation |
| Proposed on time | On `Propose` within 24 hours of the end time |
| Proposed late | On `Propose` after 24 hours |
| Disputed | On `Challenge` |
| Overturned | On `Decide` against the resolver |
| Never resolved (void) | Counted lazily, see 4.2 |
| Volume resolved | Total pool of markets finalized |

### 4.2 Void detection without a keeper

A market voids by the passage of time, so nothing runs when it happens. The record counts voids lazily: views walk the resolver's own list of market IDs (bounded to the latest 100) and derive each market's state from the clock. An optional public `Poke(id)` lets anyone store the void so later reads are O(1).

### 4.3 Derived tier (display only)

- **New**: fewer than 3 finished markets.
- **Reliable**: 3 or more finished, none overturned, none void, at most one late.
- **Watch**: any overturned or void market.

Tiers are labels computed from the raw counts, which are always shown too. They are not a score and cannot be bought.

### 4.4 Views and UI

- `ResolverJSON(addr)`: the raw counts and tier. `ResolversJSON(offset, limit)`: ranked by volume resolved.
- UI: a resolver chip on the market header and Rules card ("12 resolved, 0 disputes, Reliable"), a resolver profile page, and a gentle warning in the Create form when the chosen resolver is Watch.
- Honest limit: a fresh address is always "New". Sybil resistance is not a goal; the point is that a track record, once earned, is visible and permanent.

## 5. Feature C: all-time trader stats

### 5.1 Problem

Each market keeps only its last 50 trades, so any ranking built from trades is incomplete, and losers never call `Claim`, so loss records cannot be written on claim.

### 5.2 Design

Eager (updated on every `Buy` and `Claim`, exact and cheap): total volume, number of stakes, number of markets entered, Yes volume and No volume, total claimed.

Lazy (computed on read from the trader's own market list): realized profit and loss, wins and losses, and win rate. Only settled markets count. `PnL = claimed + refunds - staked` over settled markets.

Ranking: an ordered index (an AVL tree keyed by zero-padded volume plus address) is updated on every `Buy` in O(log n). That gives exact, paginated top-N by volume at any time. Rankings by PnL or win rate are produced off-chain from events by the web app; this is stated in the UI so no rank is presented as something the chain does not compute.

### 5.3 Views

| Function | Returns |
|---|---|
| `TraderJSON(addr)` | Eager totals plus lazy PnL, wins, losses and the list of market IDs |
| `TopTradersJSON(offset, limit, by)` | `by` is `volume`, `stakes` or `claimed`; exact and paginated |
| `StatsJSON()` | Adds unique traders, total stakes, total claimed |

### 5.4 Cost and storage

One small record per trader, one index entry per trader, and one list of market IDs per trader. Gno charges a storage deposit for what a realm stores, so the frontend must tell users that first-time stakes cost a little more than later ones.

## 6. Cross-cutting

### 6.1 Rollout

1. Implement v2 at a new path (for example `gno.land/r/<ns>/clarity2`) with the `odds` package unchanged.
2. The frontend takes a list of realm paths, reads all of them, and labels each market with its version. v1 markets keep working to the end.
3. New markets default to v2 once it is live on mainnet.

### 6.2 Test plan (Gno realm tests, plus the existing `odds` tests)

- Dispute timeline: propose, finalize, challenge, decide (both ways), arbiter timeout, no-arbiter void.
- Bond accounting returns or forfeits exactly once in every branch; stake pools are untouched by bonds.
- Payout and refund totals never exceed holdings, with a property test over random stakes.
- Reputation counts match a hand-built history; void detection with and without `Poke`.
- Trader aggregates: volume equals the sum of stakes; ordered index stays consistent after many updates.
- Clock-boundary tests at exactly the end of every window.
- An independent review of the bond logic before any mainnet deployment.

### 6.3 Milestones, tied to the retention checkpoints

| When | Deliverable | Retention criteria it supports |
|---|---|---|
| Month 1 | Reputation and all-time stats (read-only additions, no new money paths) | Unique users, community activity, a monthly release |
| Month 2 | Dispute window with arbiter and bonds, reviewed and tested | Technical depth, trust, more transactions |
| Month 3 | v2 on mainnet; leaderboard and resolver pages live | 50 unique addresses, 500 direct realm transactions, 20 monthly active addresses |
| Months 4 to 6 | Embeds and a simple API so other apps can import the realm | "At least one other project imports or uses it", 100 unique addresses, 1,500 transactions |

### 6.4 Open questions

1. Should the arbiter be a single address, a small multisig realm, or a registered set? Starting with a single address is simplest; a set is more robust.
2. Should the bond floor scale with market size beyond the 5% rule?
3. Should the creator be allowed to change the dispute window length after creation? Proposal: no, so traders can rely on it.
