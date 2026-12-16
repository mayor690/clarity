<h1 align="center">Clarity</h1>

<p align="center"><b>Prediction markets, made clear.</b><br>
A premium, minimal Yes/No prediction market on <a href="https://gno.land">Gno.land</a>, built for the Gnome Tavern hackathon.</p>

<p align="center">
  <a href="https://clarity-pred.vercel.app"><b>Live app</b></a> ·
  <a href="https://youtu.be/wmCt3Zc7ea4"><b>Demo video</b></a> ·
  <a href="https://gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity"><b>Mainnet realm</b></a> ·
  <a href="https://onyx.testnets.gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity"><b>Testnet realm</b></a> ·
  <a href="#deployment-record"><b>Deployment record</b></a>
</p>

**Mainnet deployment link:** <https://gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity><br>
**Mainnet realm or package path:** `gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity`<br>
**Odds package (passed GPAS):** `gno.land/p/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/odds`<br>
**GPAS:** <https://gpas.gno.land>

<p align="center">
  <a href="https://youtu.be/wmCt3Zc7ea4"><img src="https://img.youtube.com/vi/wmCt3Zc7ea4/maxresdefault.jpg" alt="Watch the Clarity demo video" width="100%"></a><br>
  <b>▶ <a href="https://youtu.be/wmCt3Zc7ea4">Watch the demo video</a></b>
</p>

<p align="center">
  <a href="https://clarity-pred.vercel.app"><img src="docs/screenshots/home.png" alt="Clarity home page with live markets" width="100%"></a>
</p>

<table>
  <tr>
    <td width="42%"><img src="docs/screenshots/market.png" alt="Market page with odds chart and stake panel"><br><sub>A market: odds over time, rules and the stake panel</sub></td>
    <td width="42%"><img src="docs/screenshots/leaderboard.png" alt="Leaderboard of top traders and hottest markets"><br><sub>Leaderboard, read straight from the chain</sub></td>
    <td width="16%"><img src="docs/screenshots/mobile.png" alt="Clarity on mobile"><br><sub>Mobile</sub></td>
  </tr>
</table>

- **A real Gno realm** — all money logic lives on-chain in ~300 lines of readable Gno, plus a pure math package.
- **Simple, auditable pricing** — pool-share (parimutuel). No curve, no fees, no admin.
- **A refund guarantee** — unresolved markets void themselves and return every stake.
- **A companion frontend** — Next.js (App Router, Server Components first), mobile-first, dark/light, obsessive about loading / empty / error / success states.
- **Gnoweb rendering** — the realm also renders the markets list, each market, and each user's positions as Markdown.

```
Network : Onyx testnet (chain id onyx-1)
RPC     : https://rpc.onyx.testnets.gno.land:443
Faucet  : https://onyx.testnets.gno.land/faucet
```

> **Status: live on Gno.land mainnet and the Onyx testnet.** The realm is deployed on mainnet at [`gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity`](https://gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity) (chain `gnoland-1`), and the app is live at **<https://clarity-pred.vercel.app>**. The Onyx testnet deployment keeps the demo markets. See the [deployment record](#deployment-record). Every chain-specific call is isolated in one file (`gno/r/clarity/env.gno`), so any change in Gno's stdlib is a few-line fix.

## Try it in two minutes

- **Open the live app** at <https://clarity-pred.vercel.app>. It reads the mainnet realm, so stakes use real GNOT: connect Adena, open a market (or create one) and start with a small stake.
- **See the refund guarantee for real** on the testnet deployment: [market #4](https://onyx.testnets.gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity:market/4) was never resolved, so it became void and every stake is refundable.
- **Browse the community view:** the [leaderboard](https://clarity-pred.vercel.app/leaderboard) and the activity strip on the [home page](https://clarity-pred.vercel.app) are computed from on-chain data.
- **Open any market** to see the rules card, the odds chart, the lifecycle timeline and the stake panel with its payout preview.

## Documentation

| Doc | What it covers |
|---|---|
| [`docs/MAINNET_DEPLOY.md`](docs/MAINNET_DEPLOY.md) | Mainnet deployment with `scripts/deploy-mainnet.sh` (dry run, deploy, verify, DoraHacks update) |
| [`docs/TEST_PLAN.md`](docs/TEST_PLAN.md) | Two-wallet test of stake, resolve, claim, refund and Claim all |
| [`docs/REALM_SPEC.md`](docs/REALM_SPEC.md) | Design for v2: dispute window, resolver reputation, all-time trader stats |
| [`docs/MARKETS.md`](docs/MARKETS.md) | Market creation sheet for the Create form |
| [`docs/SUBMISSION.md`](docs/SUBMISSION.md) | Hackathon checklist and project description |
| [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md) | Shot-by-shot demo script |

---

## Table of contents

1. [How it works](#how-it-works)
2. [Repository layout](#repository-layout)
3. [Architecture](#architecture)
4. [Pricing model](#pricing-model)
5. [Market lifecycle & resolution rules](#market-lifecycle--resolution-rules)
6. [Realm API reference](#realm-api-reference)
7. [Security model](#security-model)
8. [Deploying to Onyx](#deploying-to-onyx)
9. [Running the frontend](#running-the-frontend)
10. [Local development with gnodev](#local-development-with-gnodev)
11. [Testing](#testing)
12. [Frontend design notes](#frontend-design-notes)
13. [Verify before you trust](#verify-before-you-trust)
14. [Known limitations & roadmap](#known-limitations--roadmap)
15. [Demo video](#demo-video)

---

## How it works

1. **Create** — anyone opens a market: title, optional description, optional category, an end time, an optional creator note, and an optional designated resolver (defaults to the creator).
2. **Buy** — traders attach GNOT to `BuyYes` or `BuyNo`. All stakes form one shared pool.
3. **Resolve** — after the end time, the resolver (and only the resolver) records Yes or No.
4. **Claim** — winners call `Claim` and receive their pro-rata share of the **entire** pool.
5. **Void safety net** — if nobody resolves within 7 days of the end time, the market is void and everyone reclaims their stake.

Worked example: Alice stakes 3 GNOT on Yes, Bob stakes 1 GNOT on No. Pool = 4 GNOT, Yes = 75%. If Yes wins, Alice receives `3 × 4 ÷ 3 = 4 GNOT`.

## Repository layout

```
clarity/
├── gno/
│   ├── p/odds/                 Pure package: odds + payout math (+ tests)
│   │   ├── gnomod.toml
│   │   ├── odds.gno
│   │   └── odds_test.gno
│   └── r/clarity/              The realm
│       ├── gnomod.toml
│       ├── clarity.gno         Types, state, entrypoints (Create/Buy/Resolve/Claim)
│       ├── views.gno           JSON read API for the frontend (vm/qeval)
│       ├── render.gno          Markdown rendering for gnoweb
│       ├── env.gno             The ONLY file touching chain/runtime APIs
│       └── clarity_test.gno    Realm tests
├── web/                        Next.js frontend (pnpm)
├── scripts/                    build-gno, deploy, smoke, demo-calls
├── docs/DEMO_SCRIPT.md         Shot-by-shot demo video script
├── Makefile
└── README.md
```

The deployed namespace is `g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf`, and `gno/r/clarity/clarity.gno` and its `gnomod.toml` carry it. Two files still use the placeholder `YOUR_NS` (`gno/r/clarity/render.gno` and `gno/p/odds/gnomod.toml`); `scripts/build-gno.sh` substitutes it before every deploy, so the result is identical. On Gno.land your own `g1…` address is a valid namespace and needs no registration.

## Architecture

```
┌────────────┐   wallet tx (Adena, DoContract)   ┌────────────────────────────┐
│  Browser   │ ────────────────────────────────▶ │  gno.land/r/<ns>/clarity   │
│ (Next.js   │                                   │  ├─ CreateMarket           │
│  client)   │                                   │  ├─ BuyYes / BuyNo         │
└─────┬──────┘                                   │  ├─ Resolve                │
      │ fetch /api/*                             │  ├─ Claim                  │
      ▼                                          │  ├─ *JSON() views          │
┌────────────┐   abci_query vm/qeval (server)    │  └─ Render()  → gnoweb     │
│ Next.js    │ ────────────────────────────────▶ └──────────────┬─────────────┘
│ server     │                                                  │ imports
│ (RSC +     │                                   ┌──────────────▼─────────────┐
│  routes)   │                                   │ gno.land/p/<ns>/odds       │
└────────────┘                                   │ YesBps(), Payout()         │
                                                 └────────────────────────────┘
```

**Design decisions**

| Decision | Why |
|---|---|
| Pure `odds` package | Money math is stateless, tiny and independently testable; it can be audited without reading the realm. |
| `env.gno` adapter | One file contains all chain-API calls (caller, attached coins, events, clock). |
| State derived from the clock | `open → awaiting → void` is computed, never stored, so it can't drift or be mis-set. |
| `payoutFor()` shared by `Claim` and the views | The UI's "claimable" number is computed by the exact function that pays out. |
| JSON views via `vm/qeval` | The frontend reads structured data instead of scraping Markdown. |
| Server-side RPC | The browser never talks to the node; `GNO_RPC_URL` stays server-only and the app proxies two read routes. |
| Wallet only for writes | Reads are Server Components; the wallet is used client-side for transactions alone. |

## Pricing model

**Pool-share (parimutuel).** Chosen over constant-product because it is *solvent by construction* and needs no liquidity provider:

```
implied P(Yes) = YesPool / (YesPool + NoPool)          (50% when empty)
payout         = stake × TotalPool ÷ WinningPool        (rounded down)
```

- Winners' payouts sum to ≤ `TotalPool`; the realm can never owe more than it holds. Rounding dust (< 1 µGNOT per claim) stays in the realm.
- 128-bit intermediate math (`math/bits`) prevents overflow at any realistic pool size.
- Trade-off: early stakers aren't "locked in" at the price they saw — a payout depends on final pools. The UI states this next to every estimate. A CPMM/LMSR variant is a natural v2.

Edge cases, all covered by tests:

| Case | Result |
|---|---|
| Resolved, but the winning pool is empty | Everyone refunded their stake |
| Void (unresolved after grace) | Everyone refunded their stake |
| Loser calls `Claim` | Aborts with `nothing to claim` |
| Second `Claim` | Aborts with `nothing to claim` |

## Market lifecycle & resolution rules

```
 now < EndTime                       ──▶ open       (BuyYes / BuyNo)
 EndTime ≤ now < EndTime + 7 days    ──▶ awaiting   (only the resolver may Resolve)
 outcome recorded                    ──▶ resolved   (winners Claim)
 EndTime + 7 days ≤ now, no outcome  ──▶ void       (everyone Claims a refund)
```

- Only `market.Resolver` can call `Resolve`, only in `awaiting`, exactly once.
- The resolver is chosen at creation, shown on every market page, and cannot be changed.
- Constants: `MinStake` 1 GNOT · `MinDuration` 10 min · `MaxDuration` 365 d · `ResolveGrace` 7 d.

## Realm API reference

**Transactions** (crossing functions — first parameter is `cur realm`)

| Function | Args | Sends | Notes |
|---|---|---|---|
| `CreateMarket` | `title, description, category, note string, endUnix int64, resolver string` | — | Returns market ID. `resolver == ""` ⇒ creator. |
| `BuyYes` / `BuyNo` | `id uint64` | ≥ 1 GNOT in `ugnot` | Must be a direct user call; ugnot only. |
| `Resolve` | `id uint64, yes bool` | — | Resolver only, `awaiting` only. |
| `Claim` | `id uint64` | — | Returns ugnot paid. Winners or refunds. |

**Reads** (all return one JSON string; amounts are decimal strings in ugnot)

| Function | Returns |
|---|---|
| `StatsJSON()` | `{"markets":N,"volume":"…"}` |
| `ListJSON(offset, limit)` | `{"total":N,"markets":[Market…]}` newest first, `limit ≤ 100` |
| `MarketJSON(id)` | `Market` or `null` |
| `ActivityJSON(id)` | last ≤ 50 trades, newest first |
| `PositionJSON(id, addr)` | `{"yes","no","claimed","claimable"}` |
| `UserJSON(addr)` | `[{"market":Market,"position":Position}…]` |
| `MarketCount()` | `uint64` |

`Market` = `id, title, description, category, note, creator, resolver, createdAt, endTime, resolvedAt, yesPool, noPool, yesBps, traders, state ("open"|"awaiting"|"resolved"|"void"), outcome ("none"|"yes"|"no")`.

**Gnoweb routes** — `/r/<ns>/clarity` (list), `…:market/<id>`, `…:user/<address>`.

**Events** — `MarketCreated`, `Buy`, `Resolved`, `Claimed`.

## Security model

| Threat | Mitigation |
|---|---|
| Unauthorised resolution | `caller() == m.Resolver`, state must be `awaiting` |
| Double claim / reentrancy | `Claimed = true` is set **before** the banker send |
| Insolvency | Payout formula bounds total payouts by the pool; losers get nothing, never negative |
| Stuck funds (wrong coin, relayed calls) | Only `ugnot` accepted; buys must be direct user calls (`IsUserCall`) |
| Resolver disappears | Auto-void after 7 days ⇒ full refunds |
| Integer overflow | 128-bit `bits.Mul64/Div64`; amounts are `uint64` ugnot |
| Input abuse | Length limits, trimmed strings, time bounds, address validation |
| Live-object leaks | Realm never returns the live `*avl.Tree` from any exported function |

**Not mitigated (by design, documented in the UI):** a resolver can resolve dishonestly. Clarity makes the resolver visible *before* you stake and bounds the downside of absence — it does not claim to solve oracles. The resolver may also hold a position; this is visible on-chain.

## Deploying to Onyx (testnet)

> Deploying to mainnet? Use [`docs/MAINNET_DEPLOY.md`](docs/MAINNET_DEPLOY.md) and `scripts/deploy-mainnet.sh`. The steps below are for the Onyx testnet.

### Prerequisites

1. Install the Gno toolchain (`gno`, `gnokey`, `gnodev`) — see <https://docs.gno.land/builders/getting-started>.
2. Create a key and fund it from the faucet:
   ```bash
   gnokey add mykey                 # note the g1… address: this is your namespace
   # then request testnet GNOT at https://onyx.testnets.gno.land/faucet
   gnokey query bank/balances/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf -remote https://rpc.onyx.testnets.gno.land:443
   ```
3. If a deploy fails with *"has not signed the required CLA"*, sign once at `r/sys/cla` on the network and retry.

### Deploy

```bash
NS=g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf ./scripts/deploy.sh mykey
```

This substitutes your namespace, runs the odds tests, then deploys `gno.land/p/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/odds` followed by `gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity` with `gnokey maketx addpkg`.

Overrides: `CHAIN_ID`, `REMOTE`, `GAS_FEE`, `GAS_WANTED`, and `EXTRA_FLAGS` (e.g. a storage-deposit flag if your `gnokey` version requires one — run `gnokey maketx addpkg --help`).

### Verify

```bash
NS=g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf ./scripts/smoke.sh        # read-only checks
```

Browse it at `https://onyx.testnets.gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity`.

### Scripted happy path (also great for the demo)

```bash
export NS=g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf KEY=mykey
./scripts/demo-calls.sh seed                   # 5 realistic markets (add KEY2=<other key> for opposing trades)
./scripts/demo-calls.sh create                 # 15-minute market
./scripts/demo-calls.sh buy-yes 1 5            # 5 GNOT on Yes
KEY=otherkey ./scripts/demo-calls.sh buy-no 1 2
# …wait for the end time…
./scripts/demo-calls.sh resolve 1 yes
./scripts/demo-calls.sh claim 1
```

### Deployment record

**Gno.land mainnet** (chain `gnoland-1`, RPC `https://rpc.gno.land:443`)

| Item | Value |
|---|---|
| Mainnet deployment link | <https://gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity> |
| Mainnet realm path | `gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity` |
| Pure package | `gno.land/p/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/odds` (passed GPAS) |
| GPAS status | <https://gpas.gno.land> |
| Frontend | <https://clarity-pred.vercel.app> (set to mainnet with `NEXT_PUBLIC_CHAIN_ID=gnoland-1`) |

**Onyx testnet** (chain `onyx-1`, RPC `https://rpc.onyx.testnets.gno.land:443`), kept for demos

| Item | Value |
|---|---|
| Realm path | `gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity` |
| Pure package | `gno.land/p/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/odds` |
| gnoweb | <https://onyx.testnets.gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity> |

The namespace is the deployer's address, `g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf`. Two source files still use the placeholder `YOUR_NS`, which `scripts/build-gno.sh` substitutes before every deploy.

Check mainnet yourself, read-only:

```bash
gnokey query vm/qeval -remote https://rpc.gno.land:443 -data "gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity.StatsJSON()"
REMOTE=https://rpc.gno.land:443 NS=g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf ./scripts/smoke.sh
```

To deploy to mainnet yourself, follow [`docs/MAINNET_DEPLOY.md`](docs/MAINNET_DEPLOY.md).

## Running the frontend

Deployed on Vercel with **Root Directory** `web`. Set `NEXT_PUBLIC_REALM_PATH` to the realm path above.

```bash
cd web
cp .env.example .env.local        # set NEXT_PUBLIC_REALM_PATH=gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity
pnpm install
pnpm dev                          # http://localhost:3000
pnpm typecheck && pnpm build      # before shipping
```

Requirements: Node 20+, pnpm, and the [Adena](https://www.adena.app/) browser wallet. The app asks Adena to add or switch to Onyx when needed. Browsing works without a wallet.

**Environment**

| Variable | Scope | Purpose |
|---|---|---|
| `GNO_RPC_URL` | **server-only** | Node RPC used by Server Components and API routes |
| `NEXT_PUBLIC_REALM_PATH` | public | Realm package path |
| `NEXT_PUBLIC_CHAIN_ID` | public | Selects the network: `onyx-1` (testnet, default) or `gnoland-1` (mainnet). RPC, gnoweb, labels and the faucet follow from it |
| `NEXT_PUBLIC_GNOWEB_URL` / `NEXT_PUBLIC_FAUCET_URL` | public | Links |
| `NEXT_PUBLIC_GAS_FEE` / `NEXT_PUBLIC_GAS_WANTED` | public | Wallet tx limits: fee in ugnot (default 30000) and gas (default 15000000). The fee is charged in full, so keep it near the minimum price |
| `NEXT_PUBLIC_SITE_URL` | public, optional | Public origin for share cards (defaults to the Vercel production URL) |
| `NEXT_PUBLIC_WALLET_RPC_URL` / `NEXT_PUBLIC_CHAIN_NAME` | public, optional | Used to add Onyx to Adena when the wallet is on another network |

No secrets are used anywhere; nothing sensitive may ever go in a `NEXT_PUBLIC_` variable.

**Structure**

```
web/src/
├── app/                 / (list)  /markets/[id]  /create  /leaderboard  /portfolio  /how-it-works
│   └── api/             position + portfolio read proxies (server-side RPC)
├── components/          market-panel (trade/resolve/claim), create-form, portfolio-view, …
│   └── ui/              shadcn-style primitives (button, card, input, badge, skeleton)
└── lib/                 gno.ts (server-only RPC), odds.ts, format.ts, types.ts, limits.ts
```

## Local development with gnodev

```bash
./scripts/build-gno.sh g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5 .build-gno
gnodev .build-gno/p/odds .build-gno/r/clarity     # hot-reloading local chain + gnoweb
```

Then point the frontend at it: `GNO_RPC_URL=http://127.0.0.1:26657` and `NEXT_PUBLIC_REALM_PATH=gno.land/r/g1jg…/clarity`. Local chain id is `dev`; `gnodev` ships a funded `test1` key.

## Testing

```bash
make test-odds      # pure package — self-contained
make test-realm     # realm tests
```

The realm imports `gno.land/p/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/odds`. If your `gno` version can't resolve that import locally, deploy `odds` to your local `gnodev` first (or to Onyx), then re-run.

Realm tests cover: input validation · pool/odds updates · stake minimum, post-end and unknown-market rejection · resolver access control and designated resolvers · single resolution · pro-rata payouts and double-claim rejection · void refunds · "nobody backed the winner" refunds · JSON/Render smoke checks. A test-only `clockOffset` fast-forwards time; it has no production setter.

Frontend: `pnpm typecheck`, `pnpm build` and `pnpm test` (unit tests for payout, odds, lifecycle and history logic; they run on Bun).

## Frontend design notes

- **Dark-first, light supported** via CSS variables (`prefers-color-scheme`). System font stack with tabular numerals — fast and crisp.
- **Colour is never the only signal**: Yes/No always carry labels and percentages; the odds bar has an `aria-label`.
- **States everywhere**: skeleton loaders for list/detail/portfolio, empty states (no markets, no matches, no positions, wallet not connected), error states with retry, success toasts, an inline `aria-live` stake validator.
- **Micro-interactions**: odds bar eases on change, press-scale on buttons, staggered card entrance, pulse on the *Open* badge, live countdown that flips the panel from *trade* to *resolve* the moment time runs out. All respect `prefers-reduced-motion`.
- **Odds history**: each market charts how the Yes probability moved, rebuilt from the real pools and trades, so every point is exact. A stake slider previews payout, return multiple and the new odds before you sign, and confirmed stakes and claims get a short celebration.
- **Community views**: a leaderboard of top traders and hottest markets, and a live activity strip of the latest stakes and new markets, both computed from on-chain data. A light/dark toggle remembers your choice, and a short first-visit tour covers connect, stake and claim.
- **Lifecycle at a glance**: each market shows a timeline (opened, trading, outcome, payouts), a "More markets" strip, and the portfolio can claim every settled market in one wallet signature. The RPC client retries once on node hiccups, and the site ships a sitemap, robots file and web app manifest.
- **Trust surfaces**: a plain-language *Rules* card on every market (resolver, deadlines, payout formula, void date), a footer link to the realm source on gnoweb, a *How it works* page with a worked example.
- **Mobile-first**: bottom tab bar with safe-area insets, thumb-reachable actions, single-column flows that expand to two columns on desktop with a sticky action panel.
- **Server Components first**: list/detail pages render on the server; only the wallet, trade panel, create form and portfolio are client components.
- **Accessibility**: skip link, visible focus rings, labelled controls, `role=alert` errors, semantic landmarks.

## Verify before you trust

What was **confirmed against current documentation** while building this (Dec 2026):

- Onyx = chain id `onyx-1`, RPC `https://rpc.onyx.testnets.gno.land:443`, with a faucet; your own `g1…` address works as a namespace.
- Realm crossing functions take `cur realm`; banker usage is `banker.NewBanker(banker.BankerTypeRealmSend, cur)` + `SendCoins(cur.Address(), …, chain.Coins{…})`; attached coins via `chain/runtime/unsafe` `OriginSend()`.
- Package paths use the `/v0` layout (`gno.land/p/nt/avl/v0`).
- `gnomod.toml` uses `module = "…"` and `gno = "0.9"`.
- Test helpers: `testing.SetRealm(testing.NewUserRealm(addr))`, `SetOriginCaller`, `SetOriginSend`, `IssueCoins`, and `uassert.AbortsContains`.
- Adena: `window.adena.AddEstablish / GetAccount / DoContract` with `/vm.m_call` messages.

Confirmed since deployment: the realm compiles and is live on Onyx, and the frontend reads it through `vm/qeval` (the live site shows the realm's real stats and empty state). Still worth running yourself:

1. `make test-odds` and `make test-realm` (unit tests for both packages).
2. Adena's current response shape and `gasFee` units on a real wallet (`web/src/components/wallet-provider.tsx` is tolerant, but confirm with a real stake).

Suggested check: `make test-odds` → `make test-realm` → one full happy path on Onyx (create, stake from two accounts, resolve, claim).

## Known limitations & roadmap

- Resolver trust is explicit but not removed (v2: multi-sig resolvers, dispute window, or an oracle realm).
- Payouts depend on final pools (v2: CPMM/LMSR so odds lock at purchase).
- No sell-before-resolution; positions are held to settlement.
- Activity feed keeps the last 50 trades per market on-chain; a tx-indexer would enable full history.
- List endpoint caps at 100 markets per call; the frontend currently fetches the newest 100.
- Realm is unaudited. Testnet use only.

## Demo video

Watch the walkthrough: **<https://youtu.be/wmCt3Zc7ea4>**

A shot-by-shot script for re-recording lives in [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md).

## License

MIT
