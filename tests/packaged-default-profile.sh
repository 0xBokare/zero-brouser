#!/usr/bin/env bash
# Only synthetic isolated default-profile locations; no real user data.
set -euo pipefail
tmp=$(mktemp -d)
pid=""
cleanup(){ if [ -n "$pid" ]; then kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true; fi; rm -rf "$tmp"; }
trap cleanup EXIT
export XDG_CONFIG_HOME="$tmp/config"
mkdir -m 700 "$XDG_CONFIG_HOME"
mkdir -p test-diagnostics
launch(){
 local binary="$1" title="$2" window="" logfile="$3"
 "$binary" > "$logfile" 2>&1 &
 pid=$!
 for i in $(seq 1 150); do
  if ! kill -0 "$pid" 2>/dev/null; then cat "$logfile"; return 1; fi
  window=$(wmctrl -l | awk -v title="$title" 'index($0,title) {print $1; exit}')
  [ -z "$window" ] || break
  sleep .1
 done
 if [ -z "$window" ]; then wmctrl -lp; cat "$logfile"; return 1; fi
 wmctrl -ic "$window"
 for i in $(seq 1 200); do
  if ! kill -0 "$pid" 2>/dev/null; then wait "$pid"; pid=""; grep -q 'SHUTDOWN_STAGE window-closed' "$logfile"; return 0; fi
  sleep .1
 done
 cat "$logfile"; return 1
}
launch "$PWD/phase8-baseline/dist/linux-unpacked/zero-brouser" "Zero Brouser" "test-diagnostics/phase8-packaged-profile.log"
mapfile -t before < <(find "$XDG_CONFIG_HOME" -type f -name zero-layout.json)
printf 'Phase 8 packaged profile paths: %s\n' "${before[@]}"
test "${#before[@]}" -eq 1
launch "$PWD/dist/linux-unpacked/zero-brouser" "0xOwl" "test-diagnostics/0xowl-unpacked-profile.log"
mapfile -t after < <(find "$XDG_CONFIG_HOME" -type f -name zero-layout.json)
test "${#after[@]}" -eq 1
test "${before[0]}" = "${after[0]}"
launch "$PWD/squashfs-root/AppRun" "0xOwl" "test-diagnostics/0xowl-extracted-profile.log"
mapfile -t extracted < <(find "$XDG_CONFIG_HOME" -type f -name zero-layout.json)
test "${#extracted[@]}" -eq 1
test "${before[0]}" = "${extracted[0]}"
echo PHASE9_DEFAULT_PACKAGED_PROFILE_PATH_VERIFIED
