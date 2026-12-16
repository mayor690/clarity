#!/usr/bin/env bash
# Scripted happy path for demos / manual verification using gnokey.
#   NS=g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf KEY=mykey ./scripts/demo-calls.sh create
#   NS=g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf KEY=mykey ./scripts/demo-calls.sh buy-yes 1 5
#   NS=g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf KEY=mykey ./scripts/demo-calls.sh buy-no 1 2
#   NS=g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf KEY=mykey ./scripts/demo-calls.sh resolve 1 yes
#   NS=g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf KEY=mykey ./scripts/demo-calls.sh claim 1
#   NS=g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf KEY=mykey [KEY2=otherkey] ./scripts/demo-calls.sh seed
#   NS=g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf KEY=mykey ./scripts/demo-calls.sh new "<question>" "<resolution criteria>" <category> <duration-seconds>
set -euo pipefail
NS="${NS:?set NS}"; KEY="${KEY:?set KEY}"
CHAIN_ID="${CHAIN_ID:-onyx-1}"
REMOTE="${REMOTE:-https://rpc.onyx.testnets.gno.land:443}"
# Testnet default is generous. On mainnet the fee is real money and charged in full: use e.g. GAS_FEE=30000ugnot GAS_WANTED=20000000.
GAS_FEE="${GAS_FEE:-1000000ugnot}"; GAS_WANTED="${GAS_WANTED:-20000000}"
PKG="gno.land/r/${NS}/clarity"

call() { # func send args...
  local fn="$1" send="$2"; shift 2
  local args=(); for a in "$@"; do args+=(-args "$a"); done
  gnokey maketx call -pkgpath "$PKG" -func "$fn" -send "$send" "${args[@]}" \
    -gas-fee "$GAS_FEE" -gas-wanted "$GAS_WANTED" -broadcast \
    -chainid "$CHAIN_ID" -remote "$REMOTE" "$KEY"
}

market_count() {
  gnokey query vm/qeval -remote "$REMOTE" -data "${PKG}.MarketCount()" \
    | grep -oE '\([0-9]+ uint64\)' | grep -oE '[0-9]+' | head -1
}

# create <title> <description> <category> <note> <duration-seconds>
create_market() {
  call CreateMarket "" "$1" "$2" "$3" "$4" "$(( $(date +%s) + $5 ))" ""
}

# Seeds a realistic set of markets so the app never looks empty.
# KEY backs Yes on each market; if KEY2 is set it backs No, so the odds bars move.
# The last market ends in ~25 minutes and is NOT resolved: after 7 days it voids,
# which gives you a real refund flow to demo before the deadline.
seed() {
  local start; start="$(market_count)"
  local D=86400
  local titles=(
    "Will Bitcoin trade above \$100,000 on 31 December 2026?"
    "Will a prediction market win 1st place at Gnome Tavern?"
    "Will Gno.land launch a new public testnet before 31 January 2027?"
    "Will Clarity reach 50 unique traders by 17 December?"
    "Void demo: will this market ever be resolved?"
  )
  local descs=(
    "Resolves Yes if the BTC/USD spot price on a major exchange (Coinbase) is above 100,000 at 23:59 UTC on 31 December 2026."
    "Resolves Yes if the project awarded 1st place in the Gnome Tavern hackathon is a prediction market, per the official winners announcement."
    "Resolves Yes if the Gno.land team publicly announces a new public testnet (a new chain id) between now and 31 January 2027."
    "Resolves Yes if at least 50 distinct addresses have staked in any Clarity market by 17 December 2026, counted from on-chain Buy events."
    "This market is left unresolved on purpose. Seven days after trading ends it becomes void and every stake can be refunded in full."
  )
  local cats=(crypto gno gno clarity demo)
  local notes=(
    "Price source: Coinbase BTC-USD."
    "Resolved by the creator after winners are announced."
    "Resolved by the creator using official Gno.land channels."
    "Counted from on-chain events."
    "Refund guarantee demo."
  )
  local durs=($((30*D)) $((18*D)) $((45*D)) $((14*D)) 1500)
  local i id
  for i in "${!titles[@]}"; do
    create_market "${titles[$i]}" "${descs[$i]}" "${cats[$i]}" "${notes[$i]}" "${durs[$i]}"
  done
  for i in "${!titles[@]}"; do
    id=$(( start + i + 1 ))
    call BuyYes "$(( (i % 3 + 2) * 1000000 ))ugnot" "$id"
    if [ -n "${KEY2:-}" ]; then KEY="$KEY2" call BuyNo "$(( (i % 2 + 1) * 1000000 ))ugnot" "$id"; fi
  done
  echo "Seeded markets $((start + 1))..$((start + ${#titles[@]}))"
}

case "${1:-}" in
  create)
    END=$(( $(date +%s) + ${DURATION:-900} ))   # default: ends in 15 minutes
    call CreateMarket "" "Will Clarity win Gnome Tavern?" "A demo market." "demo" "Created from the demo script" "$END" "" ;;
  buy-yes) call BuyYes "$(( ${3:?gnot} * 1000000 ))ugnot" "${2:?id}" ;;
  buy-no)  call BuyNo  "$(( ${3:?gnot} * 1000000 ))ugnot" "${2:?id}" ;;
  resolve) call Resolve "" "${2:?id}" "$([ "${3:?yes|no}" = yes ] && echo true || echo false)" ;;
  claim)   call Claim "" "${2:?id}" ;;
  seed)    seed ;;
  new)     create_market "${2:?question}" "${3:-}" "${4:-}" "" "${5:?duration-seconds}" ;;
  *) echo "usage: create | seed | new <question> <criteria> <category> <seconds> | buy-yes <id> <gnot> | buy-no <id> <gnot> | resolve <id> yes|no | claim <id>"; exit 1 ;;
esac
