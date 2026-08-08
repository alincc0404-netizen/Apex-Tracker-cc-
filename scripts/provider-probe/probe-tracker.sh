#!/usr/bin/env bash
# probe-tracker.sh - Tracker Network (TRN) public-api.tracker.gg Apex probe.
# Usage:
#   export TRN_API_KEY=your_key_here
#   bash probe-tracker.sh origin SomePlayerName
# Notes:
#   - Requires BOTH an API key (https://tracker.gg/developers) AND Discord whitelisting
#     (DM 'rodex' on the Tracker Network Discord, include app link + description).
#   - Key is sent via the TRN-Api-Key header, never in the URL, never hardcoded.
#   - No-key / invalid-key both return HTTP 401 with a small JSON body (verified 2026-08-05).
#   - Exact rate limits are not published; keep calls low (<=1/s) until measured.
set -u
: "${TRN_API_KEY:?Set TRN_API_KEY env var first}"
BASE="${TRN_BASE:-https://public-api.tracker.gg/v2}"
PLATFORM="${1:-origin}"   # apex platforms: origin, xbl, psn, steam
IDENTIFIER="${2:-probe}"  # platform user id (Origin/Steam name or platform uid)
echo "== TRN probe (key length ${#TRN_API_KEY}) =="
curl -s --max-time 25 -H "TRN-Api-Key: ${TRN_API_KEY}" \
  -w "\nHTTP %{http_code}\n" \
  "${BASE}/apex/standard/profile/${PLATFORM}/${IDENTIFIER}" | head -c 2000
echo
echo "== done. Save successful JSON to fixtures/providers/tracker/ (sanitize uid/names). =="
