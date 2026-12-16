#!/usr/bin/env bash
# Deploys the Clarity pure package and realm to Gno.land (Onyx testnet by default).
#
#   NS=g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf ./scripts/deploy.sh <gnokey-key-name>
#
# Optional environment:
#   CHAIN_ID    default onyx-1
#   REMOTE      default https://rpc.onyx.testnets.gno.land:443
#   GAS_FEE     default 1000000ugnot
#   GAS_WANTED  default 50000000
#   EXTRA_FLAGS extra flags passed to `gnokey maketx addpkg`
#               (e.g. a storage deposit flag if your gnokey version requires one)
set -euo pipefail

KEY="${1:?usage: NS=g1... deploy.sh <gnokey-key-name>}"
NS="${NS:?set NS to your g1... address (your namespace)}"
CHAIN_ID="${CHAIN_ID:-onyx-1}"
REMOTE="${REMOTE:-https://rpc.onyx.testnets.gno.land:443}"
GAS_FEE="${GAS_FEE:-1000000ugnot}"
GAS_WANTED="${GAS_WANTED:-50000000}"
EXTRA_FLAGS="${EXTRA_FLAGS:-}"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BUILD="$(mktemp -d)"
trap 'rm -rf "$BUILD"' EXIT
"$ROOT/scripts/build-gno.sh" "$NS" "$BUILD" >/dev/null

echo "==> Running local tests for the pure package"
(cd "$BUILD/p/odds" && gno test . -v)

deploy() {
  local pkgpath="$1" dir="$2"
  echo "==> Deploying ${pkgpath}"
  # shellcheck disable=SC2086
  gnokey maketx addpkg \
    -pkgpath "$pkgpath" \
    -pkgdir "$dir" \
    -gas-fee "$GAS_FEE" \
    -gas-wanted "$GAS_WANTED" \
    -broadcast \
    -chainid "$CHAIN_ID" \
    -remote "$REMOTE" \
    $EXTRA_FLAGS \
    "$KEY"
}

deploy "gno.land/p/${NS}/odds" "$BUILD/p/odds"
deploy "gno.land/r/${NS}/clarity" "$BUILD/r/clarity"

cat <<DONE

Deployed.
  Realm : gno.land/r/${NS}/clarity
  gnoweb: https://onyx.testnets.gno.land/r/${NS}/clarity

Next: set NEXT_PUBLIC_REALM_PATH=gno.land/r/${NS}/clarity in web/.env.local
DONE
