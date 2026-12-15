#!/usr/bin/env bash
# Deploys Clarity to Gno.land MAINNET (gnoland-1). Real GNOT is spent: a gas fee plus a locked storage deposit.
# Safe by design: it simulates first, shows the exact cost, and only sends after you type the package path.
#
#   NS=g1youraddress ./scripts/deploy-mainnet.sh <gnokey-key-name>
#   DRY_RUN=1 NS=g1youraddress ./scripts/deploy-mainnet.sh <gnokey-key-name>     # simulate only, send nothing
#   ONLY=realm NS=g1youraddress ./scripts/deploy-mainnet.sh <gnokey-key-name>    # skip the odds package (already live)
set -euo pipefail

KEY="${1:?usage: NS=g1... deploy-mainnet.sh <gnokey-key-name>}"
NS="${NS:?set NS to the g1... address of the key (your namespace)}"
CHAIN_ID="gnoland-1"
REMOTE="https://rpc.gno.land:443"
DRY_RUN="${DRY_RUN:-0}"
ONLY="${ONLY:-}"   # ONLY=realm skips the odds package (use when it is already live)

need() { command -v "$1" >/dev/null 2>&1 || { echo "Missing '$1'. Install the Gno toolchain: https://docs.gno.land/builders/getting-started"; exit 1; }; }
need gno; need gnokey

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BUILD="$(mktemp -d)"
trap 'rm -rf "$BUILD"' EXIT

echo "== Network: ${CHAIN_ID} (${REMOTE})"

# 1. The key must exist and must be the namespace owner: only this address can deploy under gno.land/r/<NS>/...
ADDR="$(gnokey list | grep -E "^[0-9]+\. ${KEY} " | grep -oE 'g1[a-z0-9]{38}' | head -1 || true)"
[ -n "$ADDR" ] || { echo "No gnokey key named '${KEY}'. Run 'gnokey list' to see your keys."; exit 1; }
[ "$ADDR" = "$NS" ] || { echo "Key '${KEY}' is ${ADDR}, but NS is ${NS}. They must match."; exit 1; }
echo "== Key: ${KEY} (${ADDR})"

# 2. Balance
BAL_RAW="$(gnokey query "bank/balances/${ADDR}" -remote "$REMOTE" || true)"
BAL="$(echo "$BAL_RAW" | grep -oE '[0-9]+ugnot' | head -1 | grep -oE '[0-9]+' || echo 0)"
echo "== Balance: ${BAL} ugnot ($(( ${BAL:-0} / 1000000 )) GNOT)"
[ "${BAL:-0}" -gt 5000000 ] || { echo "Balance looks too low to deploy. Check the address and try again."; exit 1; }

# 3. Prepare sources with your namespace and run the pure-math tests
"$ROOT/scripts/build-gno.sh" "$NS" "$BUILD" >/dev/null
echo "== Running tests for the pure package"
(cd "$BUILD/p/odds" && gno test . -v)

deploy() {
  local pkgpath="$1" dir="$2" sim gw gf storage maxdep
  echo
  echo "== Simulating ${pkgpath} (nothing is sent)"
  sim="$(gnokey maketx addpkg -pkgpath "$pkgpath" -pkgdir "$dir" -gas-wanted 50000000 -gas-fee 1000000ugnot \
        -chainid "$CHAIN_ID" -remote "$REMOTE" -simulate only "$KEY")"
  echo "$sim"
  gw="$(echo "$sim" | sed -nE 's/.*suggested, with 5% margin: ([0-9]+)\).*/\1/p' | head -1)"
  gf="$(echo "$sim" | sed -nE 's/.*gas fee: ([0-9]+)ugnot.*/\1/p' | head -1)"
  storage="$(echo "$sim" | sed -nE 's/.*STORAGE FEE: +([0-9]+)ugnot.*/\1/p' | head -1)"
  { [ -n "$gw" ] && [ -n "$gf" ] && [ -n "$storage" ]; } || { echo "Could not read the simulation result above. Stop here and check the output."; exit 1; }
  gf=$(( gf + gf / 10 + 1 ))          # 10% headroom on the fee
  maxdep=$(( storage + storage / 5 + 1 ))   # cap the locked deposit at 120% of the estimate
  echo
  echo "   Gas fee (spent)         : ${gf} ugnot"
  echo "   Storage deposit (locked): ${storage} ugnot"
  echo "   Total                   : $(( gf + storage )) ugnot"
  [ "$DRY_RUN" = "1" ] && { echo "   DRY_RUN=1: not sending."; return 0; }
  echo
  echo "   Package paths on mainnet are PERMANENT. Type the exact path to deploy, or anything else to cancel:"
  echo "   ${pkgpath}"
  read -r answer
  [ "$answer" = "$pkgpath" ] || { echo "Cancelled. Nothing was sent."; exit 1; }
  gnokey maketx addpkg -pkgpath "$pkgpath" -pkgdir "$dir" -gas-wanted "$gw" -gas-fee "${gf}ugnot" \
    -max-deposit "${maxdep}ugnot" -broadcast -chainid "$CHAIN_ID" -remote "$REMOTE" "$KEY"
}

wait_for_package() {
  local pkgpath="$1" i
  echo
  echo "== Waiting for ${pkgpath} to be enabled (mainnet packages pass a GPAS check first)"
  for i in $(seq 1 30); do
    if gnokey query vm/qfile -remote "$REMOTE" -data "$pkgpath" >/dev/null 2>&1; then echo "   Enabled."; return 0; fi
    echo "   not enabled yet, checking again in 20s (${i}/30)"; sleep 20
  done
  echo "   Still not enabled. Look up the status at https://gpas.gno.land (search the exact path)."
  echo "   When it shows enabled, press Enter to continue."; read -r _
}

if [ "$ONLY" != "realm" ]; then
  deploy "gno.land/p/${NS}/odds" "$BUILD/p/odds"
  [ "$DRY_RUN" = "1" ] || wait_for_package "gno.land/p/${NS}/odds"
fi
deploy "gno.land/r/${NS}/clarity" "$BUILD/r/clarity"

cat <<DONE

Done. Next:
  1. Wait for the realm to be enabled: https://gpas.gno.land (search gno.land/r/${NS}/clarity)
  2. Open it: https://gno.land/r/${NS}/clarity
  3. In DoraHacks, My BUIDLs > your build > Edit > Details, add these two lines at the very top:
       Mainnet deployment link: https://gno.land/r/${NS}/clarity
       Mainnet realm or package path: gno.land/r/${NS}/clarity
DONE
