# Markets to create with Adena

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

## 1. Void demo (do this first, today)

Trading must stay open at least 10 minutes. Set the end time to about **15 minutes from now**, create it, then stake on both sides before it closes. Do not resolve it. After the 7-day grace period it voids, so you can demo a real refund before the deadline (around 11 December).

- **Question:** Void demo: will this market ever be resolved?
- **Description:** Left unresolved on purpose. Seven days after trading ends it becomes void and every stake can be refunded in full.
- **Category:** demo
- **Trading ends:** about 15 minutes from now
- **Resolver:** (blank)
- **Creator note:** Refund guarantee demo. Please do not resolve.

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

- **Question:** Will Ethereum close higher on 31 December 2026 than on 4 December 2026?
- **Description:** Resolves Yes if the ETH/USD daily close on Coinbase on 31 December 2026 (UTC) is higher than its daily close on 4 December 2026. Resolves No if it is equal or lower.
- **Category:** crypto
- **Trading ends:** 31 December 2026, 23:59 UTC
- **Resolver:** (blank)
- **Creator note:** Price source: Coinbase ETH-USD daily candles.

## 5. Clarity community goal

- **Question:** Will Clarity reach 50 unique traders by 17 December?
- **Description:** Resolves Yes if at least 50 distinct addresses have staked in any Clarity market by 17 December 2026, counted from on-chain Buy events. Resolves No otherwise.
- **Category:** clarity
- **Trading ends:** 17 December 2026, 20:00 UTC
- **Resolver:** (blank)
- **Creator note:** Share the link and help it happen.

## 6. Gnome Tavern submissions

- **Question:** Will Gnome Tavern get more than 50 submissions on DoraHacks?
- **Description:** Resolves Yes if the DoraHacks page for Gnome Tavern shows more than 50 submitted projects when submissions close. Resolves No otherwise.
- **Category:** gno
- **Trading ends:** 18 December 2026, 01:00 UTC
- **Resolver:** (blank)
- **Creator note:** Counted from the public DoraHacks project list at close.

## 7. Bitcoin year-end

- **Question:** Will Bitcoin close above $100,000 on 31 December 2026?
- **Description:** Resolves Yes if the BTC/USD daily close on Coinbase on 31 December 2026 (UTC) is above 100,000. Resolves No otherwise.
- **Category:** crypto
- **Trading ends:** 31 December 2026, 23:59 UTC
- **Resolver:** (blank)
- **Creator note:** Price source: Coinbase BTC-USD daily candles.

## After creating

1. Open each market and stake a small amount on one side. The first stake sets the odds.
2. Use a second wallet (or ask friends) to take the other side so the odds bar and chart move.
3. Reload the home page: the activity strip and leaderboard update from the new stakes.
