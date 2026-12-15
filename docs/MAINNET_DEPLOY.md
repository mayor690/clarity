# Deploy Clarity to Gno.land mainnet

> **Mainnet uses real GNOT and cannot be undone.** A package path is permanent. You run every command yourself, on your own machine. Check each address and path before you confirm.

Network: **mainnet**, chain ID `gnoland-1`, RPC `https://rpc.gno.land:443`, web viewer `https://gno.land`.
Your address (and namespace): `g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf`.

The realm will live at `gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity`, the same path as on the testnet. Only the address that owns the namespace can deploy there, so you must use the **same key** that deployed on testnet.

## Before you start

- [ ] The Gno tools (`gno`, `gnokey`) are installed. Same ones you used on testnet.
- [ ] `gnokey list` shows your key with the address above.
- [ ] The address holds GNOT on mainnet (you said 50). The deploy costs a small gas fee plus a **storage deposit** that is locked (100 ugnot per byte stored). Expect a few GNOT in total; the script prints the exact amount before it sends anything.

## Steps

**1. Get the latest code**
```bash
git clone https://github.com/mayor690/clarity   # skip if you already have it
cd clarity
git pull origin main
```

**2. Check your key and balance**
```bash
gnokey list
gnokey query bank/balances/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf -remote https://rpc.gno.land:443
```
You should see your key name and a balance of about 50000000ugnot (50 GNOT).

**3. Rehearse (sends nothing)**
Replace `<keyname>` with the key name from `gnokey list`.
```bash
DRY_RUN=1 NS=g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf ./scripts/deploy-mainnet.sh <keyname>
```
It checks the key and balance, runs the tests, simulates the deploy and prints the cost. Read the numbers.

**4. Deploy for real**
```bash
NS=g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf ./scripts/deploy-mainnet.sh <keyname>
```
- It deploys the math package first (`gno.land/p/…/odds`). Type the exact path it shows to confirm, then enter your key password.
- It then waits until that package is enabled. Mainnet packages pass an automatic check (GPAS) first, which can take a few minutes. You can watch it at https://gpas.gno.land by searching the exact path.
- It then deploys the realm (`gno.land/r/…/clarity`). Confirm the same way.

**5. Check it**
- Open https://gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity. You should see the markets page (empty at first).
- From the terminal:
  ```bash
  REMOTE=https://rpc.gno.land:443 NS=g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf ./scripts/smoke.sh
  ```
- If it says "not found", wait a minute and check https://gpas.gno.land for the status.

**6. Tell DoraHacks (required before 18 December 2026, 01:00 UTC)**
My BUIDLs > your Gnome Tavern build > Edit > Details. Add these two lines at the **very top**, then save:
```
Mainnet deployment link: https://gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity
Mainnet realm or package path: gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity
```

## Optional: point the live app at mainnet

The app reads its network from one setting. In Vercel, Settings > Environment Variables, add:

| Name | Value |
|---|---|
| `NEXT_PUBLIC_CHAIN_ID` | `gnoland-1` |

Leave `NEXT_PUBLIC_REALM_PATH` as it is (the path is the same on both networks), then redeploy. The app switches to mainnet: the header shows "Mainnet", the faucet text goes away, and stake and create screens warn that real GNOT is used. The testnet markets will not appear, because they live on the testnet.

Transaction fees in the app are now small by default (about 0.03 GNOT each) instead of the earlier 1 GNOT per transaction. If a transaction ever fails with "insufficient fees", set `NEXT_PUBLIC_GAS_FEE` higher (for example `60000`).

Mainnet starts empty. Every market and stake costs real GNOT, so create only a few, and stake small amounts from two wallets so the realm shows real activity. Stakes are refundable if a market is never resolved.

## If something goes wrong

| Message or symptom | What it means and what to do |
|---|---|
| `insufficient fees` | The network gas price rose. Run the script again; it re-simulates and recalculates. |
| `not enough deposit` | The storage deposit cap was too low. Run again; the script re-simulates and caps at 120% of the new estimate. |
| The realm step says the package `odds` is not found | The math package is not enabled yet. Wait for it at https://gpas.gno.land, then run the script again. If the odds package is already live, deploy only the realm (see below). |
| `Key '…' is …, but NS is …` | The key you named is not the namespace owner. Use the key whose address is `g10wnkk4…echf`. |
| "package already exists" | That path is already deployed. Paths are permanent. Do not deploy again; move on to step 5. |
| Anything else | Ask in the #gnome-tavern-hackathon channel on the Gno.land Discord and send me the exact message. |

**Deploying only the realm** (if the odds package is already live): add `ONLY=realm` in front, for example `ONLY=realm NS=g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf ./scripts/deploy-mainnet.sh <keyname>`.

## After mainnet

Tell me when it is live and I will add the mainnet row to the README's deployment record and the submission checklist.
