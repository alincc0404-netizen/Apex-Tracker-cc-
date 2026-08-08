#!/usr/bin/env bash
# probe-als-public.sh - Apex Legends Status API (api.mozambiquehe.re) no-key behavior probe.
# Usage: bash probe-als-public.sh
# Purpose: documents which ALS endpoints still answer without a key and their error shape.
# NOTE: since ~2024-2025 all ALS endpoints require an API key; this probe only confirms that.
set -u
BASE="${ALS_BASE:-https://api.mozambiquehe.re}"
ENDPOINTS=(
  "maprotation"
  "predator"
  "bridge?player=probe&platform=PC"
  "nametouid?player=probe&platform=PC"
  "origin?player=probe"
  "servers"
  "news"
  "store"
)
echo "== ALS no-key probe ($(date -u +%Y-%m-%dT%H:%M:%SZ)) =="
for ep in "${ENDPOINTS[@]}"; do
  code=$(curl -s -o /tmp/als_probe_body.txt -w "%{http_code}" --max-time 20 "${BASE}/${ep}")
  body=$(head -c 200 /tmp/als_probe_body.txt | tr -d '\n')
  echo "GET /${ep} -> HTTP ${code} | ${body}"
done
echo "== done. Expect HTTP 403 'Please provide an API Key' on all except /store (HTTP 200 disabled marker). =="
