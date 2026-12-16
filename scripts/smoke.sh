#!/usr/bin/env bash
# Read-only smoke test against a deployed realm.
#   NS=g10wnkk4sc2y6ezan0q935vphqe2kunyhmw6echf ./scripts/smoke.sh
set -euo pipefail
NS="${NS:?set NS}"
REMOTE="${REMOTE:-https://rpc.onyx.testnets.gno.land:443}"
PKG="gno.land/r/${NS}/clarity"
echo "== Stats";  gnokey query vm/qeval -remote "$REMOTE" -data "${PKG}.StatsJSON()"
echo "== Count";  gnokey query vm/qeval -remote "$REMOTE" -data "${PKG}.MarketCount()"
echo "== List";   gnokey query vm/qeval -remote "$REMOTE" -data "${PKG}.ListJSON(0, 5)"
echo "== Render"; gnokey query vm/qrender -remote "$REMOTE" -data "${PKG}:"
