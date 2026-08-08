#!/usr/bin/env bash
# probe-jumpmaster.sh - JumpMaster / SD.Stryder API (api.jumpmaster.xyz) public endpoints.
# Usage: bash probe-jumpmaster.sh
# Purpose: capture public (no-key) data: Predator threshold, current season, season info.
# Predator threshold is the primary key-free source for the V1.0 'Predator 门槛' module.
set -u
BASE="${JUMPMASTER_BASE:-https://api.jumpmaster.xyz}"
OUT="${PROBE_OUT_DIR:-fixtures/providers/jumpmaster}"
mkdir -p "$OUT"
echo "== JumpMaster public probe ($(date -u +%Y-%m-%dT%H:%M:%SZ)) =="
probe() {
  local label="$1" path="$2"
  local code
  code=$(curl -s -o "${OUT}/${label}.real.json" -w "%{http_code}" --max-time 20 "${BASE}/${path}")
  echo "GET /${path} -> HTTP ${code} -> ${OUT}/${label}.real.json"
}
probe "predThreshold"   "misc/predThreshold"
probe "seasons-current" "seasons/Current"
# Season data requires a season id; pass e.g. id=30:
probe "seasons-data-30" "seasons/Data?id=30"
# User stats needs a key (JumpMaster user/Stats): skip by default
echo "== done. User stats (/user/Stats) requires a JumpMaster API key; not probed here. =="
