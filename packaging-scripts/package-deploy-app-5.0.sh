#!/bin/bash
# Package deploy-app tar for Sexcapades v5.0 — THIN WRAPPER (2026-11-28).
# The pipeline lives in package-deploy.py (bundle -> bump -> package ->
# optional --deploy). This script is kept only for command compatibility.
#
# Usage: ./package-deploy-app-5.0.sh <exported-html> [timestamp]
# Output: deploy-app-v5.0-YYYY-MM-DD_HHMM-optimized.tar.gz
# Structure: capades.io/public_html/hosted/app.html + app-assets/
# (NEVER at capades.io/index.html — that overwrites the gate)
set -e
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ARGS=(--mode app)
[ -n "${1:-}" ] && ARGS+=(--src "$1")
[ -n "${2:-}" ] && ARGS+=(--timestamp "$2")
exec python3 "$DIR/packaging-scripts/package-deploy.py" "${ARGS[@]}"
