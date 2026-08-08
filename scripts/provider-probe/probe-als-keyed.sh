#!/usr/bin/env bash
# probe-als-keyed.sh - Apex Legends Status API keyed probe (run AFTER you obtain a free key).
# Usage:
#   export ALS_API_KEY=your_key_here
#   bash probe-als-keyed.sh
#   bash probe-als-keyed.sh "SomePlayerName" "PC"
# Notes:
#   - Key is read from env var ALS_API_KEY, never hardcoded.
#   - ALS uses ?auth=KEY or 'Authorization: <KEY>' header.
#   - ALS error handling is inconsistent: some errors are HTTP 403/404, some are HTTP 200 with an
#     "Error: ..." body (e.g. /bridge). Always inspect the BODY, not only the status code.
#   - Respect rate limits (default 5 req/s per docs). This script sleeps between calls.
set -u
: "${ALS_API_KEY:?Set ALS_API_KEY env var first}"
BASE="${ALS_BASE:-https://api.mozambiquehe.re}"
PLAYER="${1:-probe}"
PLATFORM="${2:-PC}"
probe() {
  local label="$1"; shift
  local code body
  code=$(curl -s -o /tmp/als_k_body.txt -w "%{http_code}" --max-time 20 "$@")
  body=$(head -c 400 /tmp/als_k_body.txt | tr -d '\n')
  echo "[${label}] HTTP ${code} | ${body}"
  sleep 1
}
echo "== ALS keyed probe (key length ${#ALS_API_KEY}) =="
probe "maprotation"        "${BASE}/maprotation?auth=${ALS_API_KEY}"
probe "maprotation-v2"     "${BASE}/maprotation?auth=${ALS_API_KEY}&version=2"
probe "predator"           "${BASE}/predator?auth=${ALS_API_KEY}"
probe "bridge-by-name"     "${BASE}/bridge?auth=${ALS_API_KEY}&player=${PLAYER}&platform=${PLATFORM}"
probe "bridge-by-uid"      "${BASE}/bridge?auth=${ALS_API_KEY}&uid=0&platform=${PLATFORM}"
probe "nametouid"          "${BASE}/nametouid?auth=${ALS_API_KEY}&player=${PLAYER}&platform=${PLATFORM}"
probe "origin"             "${BASE}/origin?auth=${ALS_API_KEY}&player=${PLAYER}"
probe "servers"            "${BASE}/servers?auth=${ALS_API_KEY}"
probe "news"               "${BASE}/news?auth=${ALS_API_KEY}&lang=en-us"
probe "games-match-history" "${BASE}/games?auth=${ALS_API_KEY}&uid=0"   # expected: unavailable to new users
echo "== done. Save successful JSON bodies to fixtures/providers/als/ (sanitize UIDs/names). =="
