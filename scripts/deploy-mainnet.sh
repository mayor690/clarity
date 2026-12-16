#!/usr/bin/env bash
# Deploys Clarity to Gno.land MAINNET (chain gnoland-1). REAL GNOT is spent and package paths are permanent.
# Based on scripts/deploy.sh, with mainnet targets and extra safety:
#   - simulates first and prints the exact cost
#   - DRY_RUN=1 never broadcasts anything
#   - you must type the exact package path to confirm each deployment
#   - deploys the odds package first, then waits for GPAS to enable it before the realm
#
#   NS=g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf ./scripts/deploy-mainnet.sh <gnokey-key-name>
#
# Optional environment:
#   DRY_RUN=1          simulate only: check everything, print costs, broadcast nothing
#   ONLY=odds|realm    deploy just one package (default: both, odds first)
#   GAS_FEE            default 30000ugnot  (one flat fee, charged in full)
#   GAS_WANTED         default 25000000    (fee / gas must reach the network price, 1ugnot per 1000 gas at the floor)
#   MAX_DEPOSIT        cap on the locked storage deposit (default: 120% of the simulated deposit)
#   GPAS_WAIT_SECONDS  how long to wait for GPAS to enable a package (default 900)
#   EXTRA_FLAGS        extra flags passed to `gnokey maketx addpkg`
set -euo pipefail

KEY="${1:?usage: NS=g1... deploy-mainnet.sh <gnokey-key-name>}"
NS="${NS:?set NS to your g1... address (your namespace)}"

# Mainnet targets are fixed on purpose: this script cannot be pointed at another network by accident.
CHAIN_ID="gnoland-1"
REMOTE="https://rpc.gno.land:443"

DRY_RUN="${DRY_RUN:-0}"
ONLY="${ONLY:-}"
GAS_FEE="${GAS_FEE:-30000ugnot}"
GAS_WANTED="${GAS_WANTED:-25000000}"
MAX_DEPOSIT="${MAX_DEPOSIT:-}"
GPAS_WAIT_SECONDS="${GPAS_WAIT_SECONDS:-900}"
GPAS_POLL_SECONDS="${GPAS_POLL_SECONDS:-15}"
EXTRA_FLAGS="${EXTRA_FLAGS:-}"

ODDS_PATH="gno.land/p/${NS}/odds"
REALM_PATH="gno.land/r/${NS}/clarity"

die() { echo "ERROR: $*" >&2; exit 1; }

# ---------- inputs ----------
case "$ONLY" in
  ""|odds|realm) ;;
  *) die "ONLY must be 'odds' or 'realm' (or unset for both), got '${ONLY}'." ;;
esac
DO_ODDS=1; DO_REALM=1
[ "$ONLY" = "odds" ] && DO_REALM=0
[ "$ONLY" = "realm" ] && DO_ODDS=0

GAS_FEE_NUM="${GAS_FEE%ugnot}"
[[ "$GAS_FEE_NUM" =~ ^[0-9]+$ ]] || die "GAS_FEE must look like 30000ugnot, got '${GAS_FEE}'."
[[ "$GAS_WANTED" =~ ^[0-9]+$ ]] || die "GAS_WANTED must be a number, got '${GAS_WANTED}'."
[[ "$NS" =~ ^g1[a-z0-9]{38}$ ]] || die "NS must be a g1... address (39-char bech32), got '${NS}'."

command -v gno >/dev/null 2>&1 || die "'gno' not found. Install the Gno toolchain: https://docs.gno.land/builders/getting-started"
command -v gnokey >/dev/null 2>&1 || die "'gnokey' not found. Install the Gno toolchain: https://docs.gno.land/builders/getting-started"

# ---------- warning banner ----------
cat <<BANNER

==================================================================================
  GNO.LAND MAINNET DEPLOYMENT  (chain ${CHAIN_ID})
==================================================================================
  Warning: Transactions on mainnet involve real funds and, once submitted, are
  irreversible.

  - This spends real GNOT: a gas fee, plus a storage deposit that is locked.
  - Package paths are PERMANENT. A deployed path cannot be changed or removed.
  - You run this yourself, outside Arc Studio, and you are responsible for it.
  - Check the key, the address and every package path below before you confirm.

  Mode      : $([ "$DRY_RUN" = "1" ] && echo "DRY RUN (nothing will be broadcast)" || echo "LIVE (will broadcast after you confirm)")
  Deploying : $([ "$DO_ODDS" = 1 ] && echo "${ODDS_PATH}")
              $([ "$DO_REALM" = 1 ] && echo "${REALM_PATH}")
  Gas       : wanted ${GAS_WANTED}, fee ${GAS_FEE_NUM}ugnot
  Remote    : ${REMOTE}
==================================================================================

BANNER

# ---------- 1. key must exist and own the namespace ----------
ADDR="$(gnokey list | grep -E "^[0-9]+\. ${KEY} " | grep -oE 'g1[a-z0-9]{38}' | head -1 || true)"
[ -n "$ADDR" ] || die "No gnokey key named '${KEY}'. Run 'gnokey list' to see your keys."
[ "$ADDR" = "$NS" ] || die "Key '${KEY}' is ${ADDR}, but NS is ${NS}. Only the namespace owner can deploy under gno.land/{p,r}/${NS}/."
echo "== Key      : ${KEY} (${ADDR})"

# ---------- 2. balance ----------
BAL_RAW="$(gnokey query "bank/balances/${ADDR}" -remote "$REMOTE" 2>&1 || true)"
BAL="$(echo "$BAL_RAW" | grep -oE '[0-9]+ugnot' | head -1 | grep -oE '[0-9]+' || true)"
[ -n "$BAL" ] || die "Could not read the balance of ${ADDR} on mainnet. Is it funded? Output: ${BAL_RAW}"
echo "== Balance  : ${BAL} ugnot ($(( BAL / 1000000 )) GNOT)"

# ---------- 3. sources + tests ----------
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BUILD="$(mktemp -d)"
trap 'rm -rf "$BUILD"' EXIT
"$ROOT/scripts/build-gno.sh" "$NS" "$BUILD" >/dev/null
if grep -rq "YOUR_NS" "$BUILD"; then die "Placeholder YOUR_NS is still present in the prepared sources."; fi
echo "== Running local tests for the pure package"
(cd "$BUILD/p/odds" && gno test . -v)

# ---------- helpers ----------
# Can we ask the node whether a package exists? Check against a package every realm of ours imports.
QFILE_OK=0
gnokey query vm/qfile -remote "$REMOTE" -data "gno.land/p/nt/avl/v0" >/dev/null 2>&1 && QFILE_OK=1

package_exists() { [ "$QFILE_OK" = 1 ] && gnokey query vm/qfile -remote "$REMOTE" -data "$1" >/dev/null 2>&1; }

# Waits until GPAS has enabled a package. Polls the node; falls back to a manual check if polling is unavailable.
wait_for_enabled() {
  local pkgpath="$1" waited=0
  echo
  echo "== Waiting for GPAS to enable ${pkgpath}"
  echo "   Status page: https://gpas.gno.land (search the exact path)"
  if [ "$QFILE_OK" = 1 ]; then
    while [ "$waited" -lt "$GPAS_WAIT_SECONDS" ]; do
      if package_exists "$pkgpath"; then echo "   Enabled."; return 0; fi
      echo "   not enabled yet (${waited}s of ${GPAS_WAIT_SECONDS}s), checking again in ${GPAS_POLL_SECONDS}s"
      sleep "$GPAS_POLL_SECONDS"; waited=$(( waited + GPAS_POLL_SECONDS ))
    done
    echo "   Timed out after ${GPAS_WAIT_SECONDS}s."
  else
    echo "   Automatic checking is not available with this gnokey."
  fi
  echo "   Check https://gpas.gno.land. When it shows the package as enabled, press Enter to continue (Ctrl+C to stop)."
  read -r _ || die "No input available; stopping before the next deployment."
  if [ "$QFILE_OK" = 1 ] && ! package_exists "$pkgpath"; then die "${pkgpath} is still not visible on the node. Try again later with ONLY=realm."; fi
}

deploy() {
  local pkgpath="$1" dir="$2" sim used price_n price_d storage req maxdep answer
  echo
  echo "== ${pkgpath}"
  if package_exists "$pkgpath"; then
    echo "   Already deployed on mainnet (paths are permanent). Skipping."
    return 0
  fi

  echo "   Simulating (nothing is sent)..."
  # Generous limits for the simulation only, so we can read the real gas use. Simulations are never charged.
  sim="$(gnokey maketx addpkg -pkgpath "$pkgpath" -pkgdir "$dir" -gas-wanted 100000000 -gas-fee 1000000ugnot \
        -chainid "$CHAIN_ID" -remote "$REMOTE" -simulate only "$KEY" 2>&1)" || { echo "$sim"; die "Simulation failed. Nothing was sent."; }
  echo "$sim" | sed 's/^/   | /'

  used="$(echo "$sim" | sed -nE 's/.*GAS USED: +([0-9]+).*/\1/p' | head -1)"
  storage="$(echo "$sim" | sed -nE 's/.*STORAGE FEE: +([0-9]+)ugnot.*/\1/p' | head -1)"
  price_n="$(echo "$sim" | sed -nE 's/.*current gas price: ([0-9]+)ugnot\/([0-9]+)gas.*/\1/p' | head -1)"
  price_d="$(echo "$sim" | sed -nE 's/.*current gas price: ([0-9]+)ugnot\/([0-9]+)gas.*/\2/p' | head -1)"
  { [ -n "$used" ] && [ -n "$storage" ] && [ -n "$price_n" ] && [ -n "$price_d" ]; } || die "Could not read gas, storage and price from the simulation above. Nothing was sent."

  # Does the configured gas cover the real use (with the same 5% margin gnokey suggests)?
  need=$(( used + used / 20 + 1 ))
  req=$(( (GAS_WANTED * price_n + price_d - 1) / price_d + 1 ))   # minimum fee for the configured gas at the current price
  sugg_fee=$(( (need * price_n + price_d - 1) / price_d + 1 )); sugg_fee=$(( sugg_fee + sugg_fee / 5 ))
  if [ "$GAS_WANTED" -lt "$need" ]; then
    echo "   Configured GAS_WANTED (${GAS_WANTED}) is below what this package needs (${need})."
    die "Re-run with:  GAS_WANTED=${need} GAS_FEE=${sugg_fee}ugnot ... (nothing was sent)"
  fi
  if [ "$GAS_FEE_NUM" -lt "$req" ]; then
    echo "   Configured GAS_FEE (${GAS_FEE_NUM}ugnot) is below the network minimum for ${GAS_WANTED} gas (${req}ugnot at ${price_n}ugnot per ${price_d} gas)."
    die "Re-run with:  GAS_FEE=$(( req + req / 5 ))ugnot ... (nothing was sent)"
  fi

  maxdep="${MAX_DEPOSIT:-$(( storage + storage / 5 + 1 ))ugnot}"
  total=$(( GAS_FEE_NUM + storage ))
  echo
  echo "   Gas fee (spent)          : ${GAS_FEE_NUM} ugnot"
  echo "   Storage deposit (locked) : ${storage} ugnot (cap ${maxdep})"
  echo "   Total                    : ${total} ugnot  (~$(( total / 1000000 )).$(( (total % 1000000) / 10000 )) GNOT)"
  [ "$BAL" -gt $(( total + 1000000 )) ] || die "Balance (${BAL} ugnot) is too low for this deployment. Nothing was sent."

  if [ "$DRY_RUN" = "1" ]; then echo "   DRY_RUN=1: not broadcasting."; return 0; fi

  echo
  echo "   !! MAINNET: this spends real GNOT and the path is permanent."
  echo "   Type the exact package path to deploy it, or anything else to cancel:"
  echo "   ${pkgpath}"
  read -r answer || answer=""
  [ "$answer" = "$pkgpath" ] || die "Cancelled. Nothing was sent."

  # shellcheck disable=SC2086
  gnokey maketx addpkg \
    -pkgpath "$pkgpath" \
    -pkgdir "$dir" \
    -gas-fee "${GAS_FEE_NUM}ugnot" \
    -gas-wanted "$GAS_WANTED" \
    -max-deposit "$maxdep" \
    -broadcast \
    -chainid "$CHAIN_ID" \
    -remote "$REMOTE" \
    $EXTRA_FLAGS \
    "$KEY"
  echo "   Broadcast done for ${pkgpath}."
}

ODDS_READY=0

# ---------- 4. deploy: odds first, then wait for GPAS, then the realm ----------
if [ "$DO_ODDS" = 1 ]; then
  deploy "$ODDS_PATH" "$BUILD/p/odds"
  if [ "$DRY_RUN" != "1" ]; then wait_for_enabled "$ODDS_PATH"; ODDS_READY=1; fi
fi

if [ "$DO_REALM" = 1 ]; then
  # The realm imports the odds package, so it must already be enabled on mainnet.
  if [ "$DRY_RUN" = "1" ]; then
    if package_exists "$ODDS_PATH"; then
      deploy "$REALM_PATH" "$BUILD/r/clarity"
    else
      echo
      echo "== ${REALM_PATH}"
      echo "   The odds package is not on mainnet yet, so the realm cannot be simulated (it imports odds)."
      echo "   Deploy odds first (ONLY=odds), wait for GPAS, then run ONLY=realm."
    fi
  else
    if [ "$ODDS_READY" != 1 ] && ! package_exists "$ODDS_PATH"; then wait_for_enabled "$ODDS_PATH"; fi
    deploy "$REALM_PATH" "$BUILD/r/clarity"
  fi
fi

# ---------- 5. what to do next ----------
echo
echo "=================================================================================="
if [ "$DRY_RUN" = "1" ]; then
  echo "  DRY RUN complete. Nothing was broadcast."
  echo "  To deploy for real, run the same command without DRY_RUN=1."
elif [ "$ONLY" = "odds" ]; then
  echo "  The odds package is deployed and enabled."
  echo "  Next, deploy the realm:  ONLY=realm NS=${NS} ./scripts/deploy-mainnet.sh ${KEY}"
else
  echo "  Done. Verify on mainnet:"
  echo
  echo "  1. GPAS status (must show the realm enabled):  https://gpas.gno.land"
  echo "  2. Open it:                                    https://gno.land/r/${NS}/clarity"
  echo "  3. Read it from the terminal:"
  echo "       gnokey query vm/qeval -remote ${REMOTE} -data \"${REALM_PATH}.StatsJSON()\""
  echo "       gnokey query vm/qrender -remote ${REMOTE} -data \"${REALM_PATH}:\""
  echo "       REMOTE=${REMOTE} NS=${NS} ./scripts/smoke.sh"
  echo "  4. DoraHacks: My BUIDLs > your build > Edit > Details. Add these two lines at the very top and save:"
  echo "       Mainnet deployment link: https://gno.land/r/${NS}/clarity"
  echo "       Mainnet realm or package path: ${REALM_PATH}"
  echo "  5. Optional, point the web app at mainnet: set NEXT_PUBLIC_CHAIN_ID=gnoland-1 in your host and redeploy."
fi
echo "=================================================================================="
