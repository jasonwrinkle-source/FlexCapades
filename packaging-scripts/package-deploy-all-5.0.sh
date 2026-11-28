#!/bin/bash
# Sexcapades v5.0 deploy-all packager — THIN WRAPPER (2026-11-28).
# The pipeline lives in package-deploy.py (bundle -> bump -> package ->
# optional --deploy). This script is kept only for command compatibility.
#
# Usage: ./packaging-scripts/package-deploy-all-5.0.sh [timestamp]
# Output: deploy-all-v5.0-YYYY-MM-DD_HHMM-optimized.tar.gz
set -e
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ARGS=(--mode all)
[ -n "${1:-}" ] && ARGS+=(--timestamp "$1")
exec python3 "$DIR/packaging-scripts/package-deploy.py" "${ARGS[@]}"
