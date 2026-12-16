#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
profile=$(mktemp -d)
trap 'rm -rf "$profile"' EXIT
export ZERO_SOAK_PROFILE="$profile"
export ZERO_SOAK_CYCLES="${ZERO_SOAK_CYCLES:-60}"
timeout --signal=TERM --kill-after=10s 620s ./node_modules/.bin/electron tests/stability-probe.cjs
