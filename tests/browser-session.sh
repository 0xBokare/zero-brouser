#!/usr/bin/env bash
set -euo pipefail
profile=$(mktemp -d /tmp/owl-session-fixture-XXXXXX)
python3 -m http.server 18741 --bind 127.0.0.1 --directory demo >/dev/null 2>&1 & a=$!
python3 -m http.server 18742 --bind 127.0.0.1 --directory demo >/dev/null 2>&1 & b=$!
trap 'kill "$a" "$b" 2>/dev/null || true; wait "$a" "$b" 2>/dev/null || true; rm -rf "$profile"' EXIT
for i in $(seq 1 40); do curl -fs http://127.0.0.1:18741/ >/dev/null && curl -fs http://127.0.0.1:18742/ >/dev/null && break; sleep .1; done
probe(){ timeout --signal=TERM --kill-after=5s 70s ./node_modules/.bin/electron tests/browser-session-probe.cjs "$profile" "$1" http://127.0.0.1:18741/ http://127.0.0.1:18742/; }
probe seed
node -e 'const a=require(process.argv[1]);require("assert/strict").deepEqual(a,{version:1,tabs:["http://127.0.0.1:18741/","http://127.0.0.1:18742/"],active:1})' "$profile/zero-browser-session.json"
probe restore
test ! -e "$profile/zero-browser-session.json"
probe after-crash
test ! -e "$profile/zero-browser-session.json"
probe opt-out
