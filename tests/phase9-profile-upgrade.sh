#!/usr/bin/env bash
# Run a pinned Phase 8 checkout, the current checkout, then the offline backup on Phase 8.
set -euo pipefail
root="$PWD"
baseline="$root/phase8-baseline"
withdrawn="$root/phase9-withdrawn"
approved="$root/phase9-approved"
test "$(git -C "$baseline" rev-parse HEAD)" = fa3a8c674cc3d5ca7c31ddd07b7d50b52220ecfc
test "$(git -C "$withdrawn" rev-parse HEAD)" = 40a0d75b3c5e7198950504a8757c62da70c5d07d
test "$(git -C "$approved" rev-parse HEAD)" = 0424c6e19955eca0228eb6326bc4ea538759ca6d
tmp=$(mktemp -d)
server=""
cleanup(){ if [ -n "$server" ]; then kill "$server" 2>/dev/null || true; wait "$server" 2>/dev/null || true; fi; rm -rf "$tmp"; }
trap cleanup EXIT
profile="$tmp/phase9-test-upgrade"
backup="$tmp/phase9-test-rollback"
mkdir -m 700 "$profile"
port=18731
python3 -m http.server "$port" --bind 127.0.0.1 --directory "$root/demo" > "$tmp/server.log" 2>&1 &
server=$!
url="http://127.0.0.1:$port"
for i in $(seq 1 30); do if curl -fs "$url/" >/dev/null; then break; fi; sleep 0.1; done
curl -fs "$url/" >/dev/null
wmctrl -m
probe(){ timeout --signal=TERM --kill-after=10s 75s "$root/node_modules/.bin/electron" "$root/tests/phase9-profile-probe.cjs" "$1" "$2" "$3" "$url" "$tmp/record.json"; }
probe "$baseline" "$profile" seed
cp -a "$profile" "$backup"
probe "$withdrawn" "$profile" verify
probe "$approved" "$profile" verify
probe "$root" "$profile" verify
probe "$baseline" "$backup" verify
echo PHASE9_ACTUAL_PHASE8_UPGRADE_AND_OFFLINE_ROLLBACK_VERIFIED
echo PHASE10_ACTUAL_APPROVED_PHASE9_PROFILE_VERIFIED
# Exercise the real Electron source entry points without an explicit userData override.
export XDG_CONFIG_HOME="$tmp/default-config"
mkdir -m 700 "$XDG_CONFIG_HOME"
launch_default(){
 local source="$1" title="$2" pid window=""
 "$root/node_modules/.bin/electron" "$source" > "$tmp/default-launch.log" 2>&1 &
 pid=$!
 for i in $(seq 1 100); do
  if ! kill -0 "$pid" 2>/dev/null; then cat "$tmp/default-launch.log"; return 1; fi
  window=$(wmctrl -l | awk -v title="$title" 'index($0,title) {print $1; exit}')
  if [ -n "$window" ]; then break; fi
  sleep .1
 done
 if [ -z "$window" ]; then wmctrl -lp; cat "$tmp/default-launch.log"; kill "$pid"; wait "$pid" || true; echo "No matching window for $title"; return 1; fi
 wmctrl -ic "$window"
 for i in $(seq 1 200); do if ! kill -0 "$pid" 2>/dev/null; then wait "$pid"; grep -q 'SHUTDOWN_STAGE window-closed' "$tmp/default-launch.log"; return 0; fi; sleep .1; done
 kill "$pid"; wait "$pid" || true; return 1
}
launch_default "$baseline" "Zero Brouser"
mapfile -t before < <(find "$XDG_CONFIG_HOME" -type f -name zero-layout.json)
printf "Baseline profile paths: %s\n" "${before[@]}"
test "${#before[@]}" -eq 1
launch_default "$withdrawn" "0xBrowser"
launch_default "$approved" "0xOwl"
launch_default "$root" "0xOwl"
mapfile -t after < <(find "$XDG_CONFIG_HOME" -type f -name zero-layout.json)
printf "Final profile paths: %s\n" "${after[@]}"
test "${#after[@]}" -eq 1
test "${before[0]}" = "${after[0]}"
echo PHASE9_DEFAULT_SOURCE_PROFILE_PATH_VERIFIED
