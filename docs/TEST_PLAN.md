# Two-wallet test plan (Adena, Onyx testnet)

Run this on the live site before deploying to mainnet. It uses the real markets already on the testnet realm, so it needs no new markets and tests every money path: stake, resolve, claim, refund and Claim all.

Prerequisites: the Adena extension on Onyx (`onyx-1`), and a little testnet GNOT in each wallet for network fees.

## The wallets

| Wallet | Address starts with | Role in this test |
|---|---|---|
| Deployer | `g10wnkk4…echf` | Resolver of market #1 |
| Trader A | `g1nm30d…dmyq3` | Staked on #1 (Yes, 5 GNOT) and #4 (15 GNOT total) |
| Trader B | `g1hpu55…92dep` | Staked on #4 (Yes, 6 GNOT) |

If you use different wallets, make two accounts in Adena and follow the same steps with your own stakes.

## State of the testnet realm when this plan was written

- **#1 "Will BTC trade above $60,000 on 10 Dec?"**: trading closed, awaiting resolution. It voids about 56 hours after this plan was written, so do step 3 soon.
- **#4 "Will Solana trade below $54 in 24hrs?"**: already void (never resolved), so refunds are open.

## Steps

1. **Connect and network.** Make sure Adena's Testnet Mode matches the network the app is on (off for mainnet, on for Onyx). Connect Adena and approve the request. Expected: the header shows your short address and the "Onyx testnet" pill. If Adena is on another network, a "Switch to Onyx" button appears and one click fixes it.
2. **Refund (single claim).** As Trader B, open market #4. Expected: the panel says "Market voided: refunds are open" with a "Refund 6 GNOT" button. Click it, approve in Adena. Expected: a confetti burst, "Refund on its way", then "Refund received" after the page refreshes.
3. **Resolve.** As the Deployer, open market #1. Expected: "Trading has closed" with "Resolve YES" and "Resolve NO". Choose YES and approve. Expected: the market flips to "Resolved: YES". A different wallet sees "The resolver hasn't recorded the outcome yet" instead of the buttons.
4. **Claim all (the main test).** As Trader A, open Portfolio. Expected: the green card "2 markets are ready to collect", with the total (5 GNOT from #1 plus 15 GNOT refund from #4 = 20 GNOT). Click "Claim all". Expected: one Adena signature, then "Claimed from 2 markets". Both rows then show "Claimed".
5. **Fallback.** If Adena rejects the two-in-one transaction, the app says "Claiming one market at a time" and asks for each claim separately. Both outcomes are fine. Note which one happened.
6. **Double claim.** Reload and try to claim #1 again as Trader A. Expected: there is nothing to claim, and the button is gone.
7. **Wrong side.** On any resolved market, a wallet that only staked on the losing side sees "Your side didn't win this time".
8. **New stake.** On an open market (for example #3 or #5), drag the slider, check the payout line and the odds bar, then stake. Expected: a confetti burst, "You're in: N GNOT on YES", and the odds and the "Odds over time" chart update after the next block.
9. **Stake limits.** Try 0.5 GNOT. Expected: "Minimum stake is 1 GNOT" and a disabled button.
10. **Create.** Create a market with a description, category and an end time at least 10 minutes away. Expected: "Your market is live", and it shows on the home page and in the activity strip.

## Record the results

For each step, note pass or fail, the exact message shown, and the transaction in Adena's History if something failed. Send me anything that failed and I will fix it.

## Automated checks

The pure logic (payout estimate, odds, lifecycle states, amount parsing, odds history) is covered by unit tests: from `web/`, run `bun test src`. These do not replace the wallet test above, because only a real wallet can confirm signing, gas and the chain's responses.
