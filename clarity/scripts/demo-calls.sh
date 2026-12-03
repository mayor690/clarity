#!/usr/bin/env bash
# Scripted happy path for demos / manual verification using gnokey.
#   NS=g1... KEY=mykey ./scripts/demo-calls.sh create
#   NS=g1... KEY=mykey ./scripts/demo-calls.sh buy-yes 1 5
#   NS=g1... KEY=mykey ./scripts/demo-calls.sh buy-no 1 2
#   NS=g1... KEY=mykey ./scripts/demo-calls.sh resolve 1 yes
#   NS=g1... KEY=mykey ./scripts/demo-calls.sh claim 1
set -euo pipefail
NS="${NS:?set NS}"; KEY="${KEY:?set KEY}"
CHAIN_ID="${CHAIN_ID:-onyx-1}"
REMOTE="${REMOTE:-https://rpc.onyx.testnets.gno.land:443}"
PKG="gno.land/r/${NS}/clarity"

call() { # func send args...
  local fn="$1" send="$2"; shift 2
  local args=(); for a in "$@"; do args+=(-args "$a"); done
  gnokey maketx call -pkgpath "$PKG" -func "$fn" -send "$send" "${args[@]}" \
    -gas-fee 1000000ugnot -gas-wanted 20000000 -broadcast \
    -chainid "$CHAIN_ID" -remote "$REMOTE" "$KEY"
}

case "${1:-}" in
  create)
    END=$(( $(date +%s) + ${DURATION:-900} ))   # default: ends in 15 minutes
    call CreateMarket "" "Will Clarity win Gnome Tavern?" "A demo market." "demo" "Created from the demo script" "$END" "" ;;
  buy-yes) call BuyYes "$(( ${3:?gnot} * 1000000 ))ugnot" "${2:?id}" ;;
  buy-no)  call BuyNo  "$(( ${3:?gnot} * 1000000 ))ugnot" "${2:?id}" ;;
  resolve) call Resolve "" "${2:?id}" "$([ "${3:?yes|no}" = yes ] && echo true || echo false)" ;;
  claim)   call Claim "" "${2:?id}" ;;
  *) echo "usage: create | buy-yes <id> <gnot> | buy-no <id> <gnot> | resolve <id> yes|no | claim <id>"; exit 1 ;;
esac
