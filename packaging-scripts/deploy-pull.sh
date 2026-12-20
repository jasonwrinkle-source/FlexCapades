#!/usr/bin/env bash
# deploy-pull.sh — server-side pull deploy.
#
# Usage: packaging-scripts/deploy-pull.sh <package-url> <expected-md5>
#
# SSHes to the `hostinger` alias, downloads the package on the server
# (nothing large crosses the local uplink), verifies its MD5 — aborting
# before extraction on mismatch — then extracts into ~/domains and
# prints DEPLOYED.
set -euo pipefail

if [ "$#" -ne 2 ]; then
  echo "usage: $0 <package-url> <expected-md5>" >&2
  exit 2
fi

URL="$1"
MD5="$2"

ssh hostinger "set -e; cd ~/domains && curl -fL -o /tmp/deploy.tar.gz '$URL' && echo '$MD5  /tmp/deploy.tar.gz' | md5sum -c - && tar -xzf /tmp/deploy.tar.gz && echo DEPLOYED"
