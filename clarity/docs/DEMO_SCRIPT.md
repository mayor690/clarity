# Clarity — Demo video script (≈ 2:30)

**Goal:** show a complete, trustworthy product in one take: Create → Browse → Buy → Track → Resolve → Claim, then land the refund guarantee.

## Before recording (10 min)

- Deploy to Onyx; set `NEXT_PUBLIC_REALM_PATH`; run `pnpm build && pnpm start`.
- Two Adena accounts funded from the faucet: **Alice** (creator/resolver/Yes) and **Bob** (No).
- Pre-create one market ending **a few minutes out** so the end-of-trading flip happens on camera, and use `scripts/demo-calls.sh create` with `DURATION=240`.
- Record at 1440×900 for desktop and a second pass at 390×844 for mobile. Dark mode. Hide bookmarks. Zoom 110%.

## Script

| Time | Screen | Voiceover |
|---|---|---|
| 0:00 | Landing hero, skeletons resolve into cards | "Clarity is a prediction market that does one thing: makes the rules obvious. Every rule you're about to see lives in a Gno realm you can read on-chain." |
| 0:12 | Scroll markets; type in search, click a category chip | "Markets are cards with live odds, volume, and time left. Search and filters are instant." |
| 0:25 | **Create** → type a question, watch the live preview card update; click "24 hours" preset | "Creating a market takes seconds. The preview updates as you type, and validation matches the contract exactly." |
| 0:45 | Connect Adena → Create → wallet approval → success toast | "One transaction. The resolver defaults to me, and it's shown to every trader." |
| 0:55 | Open the market. Pan across the odds hero, then the **Rules** card | "Here's the trust layer: who resolves, when trading closes, the payout formula, and the date the market voids if nobody resolves." |
| 1:10 | Switch to Bob. Stake 2 GNOT on **No**; point at the "if No wins you receive" estimate | "Stakes form one pool. The panel shows my estimated payout and how my stake moves the odds — and says plainly that it's an estimate." |
| 1:25 | Switch to Alice. Stake 5 GNOT on **Yes**. Odds bar animates. Activity feed updates | "Odds are simply each side's share of the pool. No curve, no fees." |
| 1:40 | **Portfolio** (mobile viewport): positions, totals | "Portfolio shows everything I've staked and what's claimable." |
| 1:50 | Market page: countdown hits zero → panel flips to **Trading has closed** | "When the clock runs out, the panel changes by itself." |
| 1:58 | Alice clicks **Resolve YES** → toast | "Only the resolver can resolve — enforced on-chain." |
| 2:08 | Alice clicks **Claim 7 GNOT** → toast → "Already claimed" | "Winners split the whole pool. Alice staked five and receives everything: seven." |
| 2:18 | Open the **gnoweb** page for the same market in a new tab | "And the same market renders directly from the realm on gnoweb — nothing hidden." |
| 2:25 | Show a void market (pre-made) with **Refund** button | "If a resolver ever disappears, the market voids after seven days and everyone gets their stake back. Clarity: prediction markets, made clear." |

## Pre-made void market (for the last shot)

Void needs 7+ days after the end time, so create one **at least 8 days earlier** with a 10-minute duration and one stake, or record that shot against a market you prepared in advance.

## B-roll ideas

- Slow zoom on the odds bar animating after a stake.
- Keyboard-only navigation (focus rings) for an accessibility beat.
- Toggle the OS to light mode to show the light theme.
- `gnokey query vm/qeval … StatsJSON()` in a terminal, to show real chain data.

## Talking points for judges

1. **Real Gno**: realm + pure package + gnoweb rendering + realm tests.
2. **Security**: checks-effects-interactions, direct-call-only buys, only-ugnot, overflow-safe math, auto-void.
3. **Product**: every state designed — loading, empty, error, success — on mobile first.
4. **Transparency**: the UI's "claimable" is computed by the same function that pays.
