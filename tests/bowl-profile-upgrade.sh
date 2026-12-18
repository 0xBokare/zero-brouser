#!/usr/bin/env bash
# Actual pinned 0xOwl source and Bowl current source, synthetic profile only.
set -euo pipefail
root="$PWD"
old="$root/phase13-baseline"
test "$(git -C "$old" rev-parse HEAD)" = dd4a8a1c431821de1b49c19e30ed1727b02a4168
tmp=$(mktemp -d)
pid=""
cleanup(){ if [ -n "$pid" ]; then kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true; fi; rm -rf "$tmp"; }
trap cleanup EXIT
profile="$tmp/phase9-test-bowl-upgrade"
backup="$tmp/phase9-test-bowl-rollback"
mkdir -m 700 "$profile" "$tmp/project"
printf 'synthetic retained project\n' > "$tmp/project/README.md"
printf '{"view":"console","profile":"bash"}\n' > "$profile/zero-native-terminal-preferences.json"
python3 -c 'import json,sys; print(json.dumps([sys.argv[1]]))' "$tmp/project" > "$profile/zero-project-recents.json"
chmod 600 "$profile"/zero-*.json
python3 -m http.server 18743 --bind 127.0.0.1 --directory "$root/demo" > "$tmp/http.log" 2>&1 &
pid=$!
for i in $(seq 1 50); do if curl -fs --max-time 2 http://127.0.0.1:18743/ >/dev/null; then break; fi; sleep .1; done
probe(){ timeout --signal=TERM --kill-after=10s 75s "$root/node_modules/.bin/electron" "$root/tests/phase9-profile-probe.cjs" "$1" "$2" "$3" http://127.0.0.1:18743 "$tmp/record.json" bowl-upgrade; }
probe "$old" "$profile" seed
cp -a "$profile" "$backup"
probe "$root" "$profile" verify
probe "$old" "$backup" verify
echo BOWL_PINNED_0XOWL_PROFILE_UPGRADE_AND_OFFLINE_ROLLBACK_PASS
