# Gnome Tavern submission pack

Deadline: **18 December 2026, 01:00 UTC**. Submit on DoraHacks.

## Requirements checklist

| Requirement | Status |
|---|---|
| Live deployment on Gno.land testnet, with link | Done: [realm on Onyx](https://onyx.testnets.gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity) |
| Live deployment on Gno.land mainnet (required since 11 December), with link added to the top of the DoraHacks build Details | Deployed: [mainnet realm](https://gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity). Add the two lines below to the DoraHacks Details before 18 December 01:00 UTC |
| Public code repository | Done: <https://github.com/mayor690/clarity> |
| Genuine Gno component (realm or package) | Done: `gno/r/clarity` and `gno/p/odds` |
| README that explains what it does and how to use it | Done: `README.md` |
| Demo video | Done: <https://youtu.be/wmCt3Zc7ea4> |
| Short project description | Below |
| Name does not use the "Gno" prefix | Done: "Clarity" |

## Mainnet lines for the top of the DoraHacks Details

```
Mainnet deployment link: https://gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity
Mainnet realm or package path: gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity
```

Odds package (passed GPAS): `gno.land/p/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/odds`. GPAS: https://gpas.gno.land

## Before you record and submit

1. Seed the app so it has real activity: `NS=g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf KEY=<key> KEY2=<second key> ./scripts/demo-calls.sh seed`
   - Needs two funded Onyx accounts (use the faucet). Each creation and stake costs a small network fee.
   - A void demo market now exists already (testnet market #4), so there is no need to create another: a new one could not turn void before the deadline.
2. Run `make test-odds` and `make test-realm` and paste the passing output into the README if you like.
3. Do one full flow with Adena on the live site: create, stake from two accounts, resolve, claim.
4. Add the demo link (<https://youtu.be/wmCt3Zc7ea4>) to the DoraHacks submission page. It is already in the README.

## Short description (paste into DoraHacks)

Clarity is a binary prediction market on Gno.land that does one thing: make the rules obvious. Anyone can open a Yes/No market, stake GNOT on a side, and winners split the whole pool. Pricing is simple pool-share, with no fees and no admin. The resolver is named on every market before you stake, and if nobody resolves within seven days of the end time, the market voids itself and every stake is refundable. All money logic lives in a small, readable Gno realm with a separately tested math package, and the realm also renders the markets directly in gnoweb. A Next.js app on top adds live odds, payout estimates, a portfolio, wallet network switching and shareable market cards.

## How Clarity maps to the judging criteria

| Criterion | What to point at |
|---|---|
| Technical quality (40%) | Pure `odds` package with 128-bit math and tests; one file (`env.gno`) for all chain calls; state derived from the clock; payout function shared by `Claim` and the read views so the UI can never disagree with the realm; refund paths for void and "nobody backed the winner" |
| User appeal (20%) | Live odds, payout estimate before you stake, portfolio, search and sort, mobile layout, shareable market links with social cards |
| Creativity (20%) | Trust-first design: rules card on every market, resolver shown up front, built-in refund guarantee, gnoweb rendering of the same data |
| Docs and demo (20%) | README with architecture, API reference and security model; demo script; this pack |

## Honest limitations to state

- A resolver can resolve dishonestly. Clarity makes the resolver visible before you stake and bounds the downside of absence. It does not claim to solve oracles.
- Parimutuel pricing: a payout depends on the final pools, not the odds at the time you staked. The UI says so next to every estimate.

## After the hackathon (retention prize)

Winners earn more by staying live on mainnet with real usage (unique addresses, transactions that call the realm directly, monthly active users, monthly releases, public updates). Suggested first steps: resolver reputation, a dispute window, and a mainnet deployment after an independent review.

## Docs for judges

- [`docs/TEST_PLAN.md`](TEST_PLAN.md): the two-wallet wallet test (stake, resolve, claim, refund, Claim all).
- [`docs/REALM_SPEC.md`](REALM_SPEC.md): the v2 realm design (dispute window, resolver reputation, all-time trader stats).
- [`docs/MARKETS.md`](MARKETS.md): the market creation sheet.
