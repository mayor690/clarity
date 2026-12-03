#!/usr/bin/env bash
# Copies ./gno into a temp dir with YOUR_NS replaced by the given namespace.
# Usage: scripts/build-gno.sh <namespace> <out-dir>
set -euo pipefail
NS="${1:?usage: build-gno.sh <namespace (your g1... address)> <out-dir>}"
OUT="${2:?usage: build-gno.sh <namespace> <out-dir>}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
rm -rf "$OUT" && mkdir -p "$OUT"
cp -R "$ROOT/gno/." "$OUT/"
# portable in-place sed (GNU + BSD)
find "$OUT" -type f \( -name '*.gno' -o -name 'gnomod.toml' \) -print0 \
  | xargs -0 sed -i.bak "s/YOUR_NS/${NS}/g"
find "$OUT" -name '*.bak' -delete
echo "Prepared Gno sources for namespace ${NS} in ${OUT}"
