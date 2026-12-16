# Deploy Clarity to Gno.land mainnet

> **Warning: Transactions on mainnet involve real funds and, once submitted, are irreversible.** Package paths are permanent. You run these commands yourself, outside Arc Studio, and you are responsible for them.

| | |
|---|---|
| Chain / RPC | `gnoland-1` / `https://rpc.gno.land:443` |
| Namespace (your address) | `g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf` |
| Packages | `gno.land/p/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/odds`, then `gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity` |
| Default cost | fee `30000ugnot` (spent) plus a locked storage deposit (100 ugnot per byte; the script prints the exact figure) |

Use the **same key** that deployed on testnet. Only the owner of the namespace can deploy under it.

## Steps

```bash
# 1. Latest code
git pull origin main && cd clarity     # or: cd into your clone of github.com/mayor690/clarity

# 2. Key and balance
gnokey list
gnokey query bank/balances/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf -remote https://rpc.gno.land:443

# 3. Dry run: simulates, prints the cost, broadcasts nothing
export NS=g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf
DRY_RUN=1 ./scripts/deploy-mainnet.sh <keyname>

# 4. Deploy for real (odds first, waits for GPAS, then the realm)
./scripts/deploy-mainnet.sh <keyname>
```

In step 4 the script stops before each package and asks you to **type the exact package path**. Anything else cancels and sends nothing. After the odds package it waits until GPAS has enabled it (check https://gpas.gno.land), then deploys the realm.

## Options

| Variable | Meaning |
|---|---|
| `DRY_RUN=1` | Simulate only. Nothing is broadcast. |
| `ONLY=odds` or `ONLY=realm` | Deploy just one package. Use `ONLY=realm` if odds is already live. |
| `GAS_FEE` | Default `30000ugnot`. |
| `GAS_WANTED` | Default `25000000`. The fee divided by this must reach the network price (1 ugnot per 1000 gas at the floor). |
| `MAX_DEPOSIT` | Cap on the locked deposit. Default: 120% of the simulated deposit. |
| `GPAS_WAIT_SECONDS` | How long to wait for GPAS. Default `900`. |

If the simulation shows the gas or fee is too low, the script stops and prints the exact values to re-run with. It never sends a transaction it expects to fail.

## Verify

```bash
gnokey query vm/qeval   -remote https://rpc.gno.land:443 -data "gno.land/r/$NS/clarity.StatsJSON()"
gnokey query vm/qrender -remote https://rpc.gno.land:443 -data "gno.land/r/$NS/clarity:"
REMOTE=https://rpc.gno.land:443 ./scripts/smoke.sh
```
Open https://gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity and check https://gpas.gno.land shows the realm enabled.

## Tell DoraHacks (before 18 December 2026, 01:00 UTC)

My BUIDLs > your build > Edit > Details. Put these two lines at the very top and save:

```
Mainnet deployment link: https://gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity
Mainnet realm or package path: gno.land/r/g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf/clarity
```

## Optional: point the web app at mainnet

Set `NEXT_PUBLIC_CHAIN_ID=gnoland-1` in your host (for example Vercel) and redeploy. The header, footer and wallet prompts switch to mainnet and warn that stakes use real GNOT. Mainnet starts empty, so create only a few markets and stake small amounts.

## If the wallet will not connect on mainnet

Adena approves each site **per network**. A site you approved on the Onyx testnet is not yet approved on mainnet, and mainnet only appears in Adena while **Testnet Mode is off**.

1. In Adena open **Settings > Change Network**, turn **Testnet Mode off**, and choose **Gno.land Mainnet** (`gnoland-1`).
2. Reload the app and click **Connect**. Approve the request in the Adena pop-up. It names this site and the network.
3. The orange banner under the header names the problem when something is off (wrong network, locked wallet, rejected request) and has a **Switch** button.
4. On a phone there is no browser extension: open the app inside the **Adena app's browser**.
5. **Nothing opens when you click a button (create market, stake):** Adena allows one request at a time. If an earlier window is still open or hidden, new requests are refused. Click the Adena icon in the toolbar (it may sit under the puzzle-piece menu), approve or reject the pending request, then try again. Clarity shows "Waiting for your signature in Adena" while it waits and the exact reason if the request fails. Fees and gas are set by Adena in its approval window.
6. Still stuck: click the address button, then **Refresh from Adena**, and send me the exact message shown.

## If it fails

| Message | What to do |
|---|---|
| `Key '...' is ..., but NS is ...` | Use the key whose address is the namespace. |
| `Configured GAS_WANTED ... is below` or `GAS_FEE ... is below` | Re-run with the values the script prints. |
| `Balance ... is too low` | Fund the address, or deploy one package at a time with `ONLY=`. |
| Realm step cannot find odds | Odds is not enabled yet. Wait on https://gpas.gno.land, then run with `ONLY=realm`. |
| `Already deployed ... Skipping` | That path exists. Paths are permanent, so move on to verifying. |
| Anything else | Ask in the #gnome-tavern-hackathon channel on the Gno.land Discord and send the exact message. |
