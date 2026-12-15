# Markets to create with Adena

> Updated 15 December 2026. On mainnet every market and stake uses real GNOT, so create only the few you need there. The testnet realm is the place for demos.

Open the site, connect Adena (Onyx testnet), go to **Create**, and fill the form with the values below. Copy and paste each field exactly.

## How the form fields work

| Field | Required | Limit | Tip |
|---|---|---|---|
| Question | Yes | 120 characters | Must be answerable with Yes or No. End with a question mark. |
| Description | No | 1000 characters | Put the resolution criteria and the source of truth here. It appears in the market header. |
| Category | No | 24 characters | Lowercase one word. It becomes a filter chip on the home page. |
| Trading ends | Yes | 10 minutes to 1 year from now | The picker uses your device's local time. Times below are UTC, so convert them. |
| Resolver | No | A `g1...` address | Leave blank and you resolve it yourself. |
| Creator note | No | 280 characters | A short heads-up for traders. |

Every create costs a small network fee, and your wallet asks you to approve it. Once a market exists it cannot be edited or deleted, so read each one before approving.

## 1. Void demo (already live, skip)

Market #4 on the testnet realm already became void after its resolver never recorded an outcome, so the refund flow can be shown for real. A new void demo could not turn void before the 18 December deadline (it needs 7 days after trading ends), so do not create another one for the submission.

## 2. Will a prediction market win Gnome Tavern?

- **Question:** Will a prediction market win 1st place at Gnome Tavern?
- **Description:** Resolves Yes if the project awarded 1st place in the Gnome Tavern hackathon is a prediction market, according to the official winners announcement. Resolves No otherwise.
- **Category:** gno
- **Trading ends:** 22 December 2026, 00:00 UTC
- **Resolver:** (blank)
- **Creator note:** Winners are announced 21 December. Resolved right after.

## 3. New Gno.land testnet

- **Question:** Will Gno.land launch a new public testnet before 31 January 2027?
- **Description:** Resolves Yes if the Gno.land team publicly announces a new public testnet with a new chain id between now and 31 January 2027. Upgrades to an existing testnet do not count. Resolves No otherwise.
- **Category:** gno
- **Trading ends:** 31 January 2027, 23:59 UTC
- **Resolver:** (blank)
- **Creator note:** Source: official Gno.land announcements and docs.

## 4. Ethereum year-end

- **Question:** Will Ethereum close higher on 31 December 2026 than on 15 December 2026?
- **Description:** Resolves Yes if the ETH/USD daily close on Coinbase on 31 December 2026 (UTC) is higher than its daily close on 15 December 2026. Resolves No if it is equal or lower.
- **Category:** crypto
- **Trading ends:** 31 December 2026, 23:59 UTC
- **Resolver:** (blank)
- **Creator note:** Price source: Coinbase ETH-USD daily candles.

## 5. Clarity community goal

- **Question:** Will Clarity reach 25 unique traders by 31 December?
- **Description:** Resolves Yes if at least 25 distinct addresses have staked in any Clarity market by 31 December 2026, counted from on-chain Buy events. Resolves No otherwise.
- **Category:** clarity
- **Trading ends:** 31 December 2026, 20:00 UTC
- **Resolver:** (blank)
- **Creator note:** Share the link and help it happen.

## 6. Gnome Tavern builds

- **Question:** Will Gnome Tavern end with more than 600 builds on DoraHacks?
- **Description:** Resolves Yes if the DoraHacks page for Gnome Tavern shows more than 600 builds when submissions close. Resolves No otherwise. For reference, public hackathon stats showed 512 builds on 11 December 2026.
- **Category:** gno
- **Trading ends:** 18 December 2026, 01:00 UTC
- **Resolver:** (blank)
- **Creator note:** Counted from the public DoraHacks project list at close. Create this one first, because it closes soon.

## 7. Bitcoin year-end

- **Question:** Will Bitcoin close higher on 31 December 2026 than on 15 December 2026?
- **Description:** Resolves Yes if the BTC/USD daily close on Coinbase on 31 December 2026 (UTC) is higher than its daily close on 15 December 2026. Resolves No if it is equal or lower.
- **Category:** crypto
- **Trading ends:** 31 December 2026, 23:59 UTC
- **Resolver:** (blank)
- **Creator note:** Price source: Coinbase BTC-USD daily candles.

## After creating

1. Open each market and stake a small amount on one side. The first stake sets the odds.
2. Use a second wallet (or ask friends) to take the other side so the odds bar and chart move.
3. Reload the home page: the activity strip and leaderboard update from the new stakes.
