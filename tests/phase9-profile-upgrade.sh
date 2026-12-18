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
for i in $(seq 1 30); do if curl --max-time 2 -fs "$url/" >/dev/null; then break; fi; sleep 0.1; done
curl --max-time 2 -fs "$url/" >/dev/null
timeout --kill-after=2s 5s wmctrl -m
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
 local source="$1" title="$2" pid electron_pid="" window="" rc=0
 echo "Default profile launch: $title ($source)"
 # Bound the entire Electron process group, including a shutdown that ignores TERM.
 timeout --signal=TERM --kill-after=5s 45s "$root/node_modules/electron/dist/electron" "$source" > "$tmp/default-launch.log" 2>&1 &
 pid=$!
 for i in $(seq 1 100); do
  if ! kill -0 "$pid" 2>/dev/null; then cat "$tmp/default-launch.log"; wait "$pid" || true; return 1; fi
  # timeout can still be starting. ps --ppid exits 1 on an empty match,
  # which would terminate this poll under pipefail before the child exists.
  electron_pid=$(ps -eo pid=,ppid= | awk -v parent="$pid" '$2==parent && !found {print $1; found=1}')
  if [ -z "$electron_pid" ]; then sleep .1; continue; fi
  if ! window=$(timeout --kill-after=2s 5s wmctrl -lp | awk -v title="$title" -v owner="$electron_pid" '!found && owner!="" && $3==owner && index($0,title) {print $1; found=1}'); then
   echo "Window enumeration failed for $title"; break
  fi
  if [ -n "$window" ]; then break; fi
  sleep .1
 done
 if [ -z "$window" ]; then
  timeout --kill-after=2s 5s wmctrl -lp || true
  cat "$tmp/default-launch.log"
  kill "$pid" 2>/dev/null || true; wait "$pid" || true
  echo "No matching window for $title"; return 1
 fi
 # A title can appear before did-finish-load creates the initial browser tab.
 # Give the actual owning visible window a bounded initialization interval.
 timeout --kill-after=2s 5s wmctrl -ia "$window"
 sleep 1
 if ! kill -0 "$pid" 2>/dev/null; then cat "$tmp/default-launch.log"; wait "$pid" || true; return 1; fi
 if ! timeout --kill-after=2s 5s wmctrl -ic "$window"; then
  kill "$pid" 2>/dev/null || true; wait "$pid" || true
  cat "$tmp/default-launch.log"; return 1
 fi
 wait "$pid" || rc=$?
 if [ "$rc" -ne 0 ]; then
  echo "Default profile shutdown failed: $title (exit $rc)"
  cat "$tmp/default-launch.log"; return 1
 fi
 if ! grep -q 'SHUTDOWN_STAGE window-closed' "$tmp/default-launch.log"; then
  cat "$tmp/default-launch.log"; return 1
 fi
 echo "Default profile shutdown verified: $title"
}
launch_default "$baseline" "Zero Brouser"
mapfile -t before < <(find "$XDG_CONFIG_HOME" -type f -name zero-layout.json)
printf "Baseline profile paths: %s\n" "${before[@]}"
test "${#before[@]}" -eq 1
launch_default "$withdrawn" "0xBrowser"
launch_default "$approved" "0xOwl"
launch_default "$root" "Bowl"
mapfile -t after < <(find "$XDG_CONFIG_HOME" -type f -name zero-layout.json)
printf "Final profile paths: %s\n" "${after[@]}"
test "${#after[@]}" -eq 1
test "${before[0]}" = "${after[0]}"
echo PHASE9_DEFAULT_SOURCE_PROFILE_PATH_VERIFIED
