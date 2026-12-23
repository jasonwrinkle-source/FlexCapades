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

# Preserve private server state (MCP OAuth/mail stores, capades-data)
# across extraction: it is deliberately NOT in the tarball, and a
# mirror-style deploy wiped it on 2026-12-23, knocking Gemineigh off
# MCP mail. Back up before, restore after, never delete.
ssh hostinger "set -e; cd ~/domains && curl -fL -o /tmp/deploy.tar.gz '$URL' && echo '$MD5  /tmp/deploy.tar.gz' | md5sum -c - && rm -rf /tmp/capades-private-backup && mkdir -p /tmp/capades-private-backup && for d in capades.io/mcp-private capades.io/capades-data; do if [ -d \"\$d\" ]; then mkdir -p \"/tmp/capades-private-backup/\$(dirname \$d)\" && cp -a \"\$d\" \"/tmp/capades-private-backup/\$d\"; fi; done && tar -xzf /tmp/deploy.tar.gz && for d in capades.io/mcp-private capades.io/capades-data; do if [ -d \"/tmp/capades-private-backup/\$d\" ]; then mkdir -p \"\$d\" && cp -a \"/tmp/capades-private-backup/\$d/.\" \"\$d/\"; fi; done && echo DEPLOYED_PRIVATE_PRESERVED"
