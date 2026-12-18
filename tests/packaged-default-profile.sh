#!/usr/bin/env bash
# Only synthetic isolated default-profile locations; no real user data.
set -euo pipefail
tmp=$(mktemp -d)
pid=""
cleanup(){
 if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
  # Only reached on failure. Never wait indefinitely for a stuck Electron child.
  kill "$pid" 2>/dev/null || true
  for i in $(seq 1 30); do kill -0 "$pid" 2>/dev/null || break; sleep .1; done
  kill -KILL "$pid" 2>/dev/null || true
  wait "$pid" 2>/dev/null || true
 fi
 rm -rf "$tmp"
}
trap cleanup EXIT
export XDG_CONFIG_HOME="$tmp/config"
mkdir -m 700 "$XDG_CONFIG_HOME"
mkdir -p test-diagnostics
launch(){
 local binary="$1" title="$2" window="" logfile="$3"
 echo "Checking packaged default profile for $title ($binary)"
 "$binary" --force-renderer-accessibility > "$logfile" 2>&1 &
 pid=$!
 for i in $(seq 1 150); do
  if ! kill -0 "$pid" 2>/dev/null; then cat "$logfile"; return 1; fi
  window=$(wmctrl -lp | awk -v owner="$pid" -v title="$title" '$3 == owner && index($0,title) {print $1; exit}')
  [ -z "$window" ] || break
  sleep .1
 done
 if [ -z "$window" ]; then wmctrl -lp; cat "$logfile"; return 1; fi
 # The native title exists before did-finish-load creates the first tab.
 timeout -k 3s 25s /usr/bin/python3 tests/phase13-packaged.py "$binary" default-profile --wait-for-tab
 wmctrl -ic "$window"
 for i in $(seq 1 200); do
  if ! kill -0 "$pid" 2>/dev/null; then wait "$pid"; pid=""
   grep -E '^SHUTDOWN_STAGE begin [1-9][0-9]* ' "$logfile" || { cat "$logfile"; return 1; }
   grep -q 'SHUTDOWN_STAGE window-closed' "$logfile"; return 0; fi
  sleep .1
 done
 cat "$logfile"; return 1
}
baseline="${1:-$PWD/phase8-baseline/dist/linux-unpacked/zero-brouser}"
legacyTitle="${2:-Zero Brouser}"
launch "$baseline" "$legacyTitle" "test-diagnostics/legacy-packaged-profile.log"
mapfile -t before < <(find "$XDG_CONFIG_HOME" -type f -name zero-layout.json)
printf 'Legacy packaged profile paths: %s\n' "${before[@]}"
test "${#before[@]}" -eq 1
launch "$PWD/dist/linux-unpacked/zero-brouser" "Bowl" "test-diagnostics/bowl-unpacked-profile.log"
mapfile -t after < <(find "$XDG_CONFIG_HOME" -type f -name zero-layout.json)
test "${#after[@]}" -eq 1
test "${before[0]}" = "${after[0]}"
launch "$PWD/squashfs-root/AppRun" "Bowl" "test-diagnostics/bowl-extracted-profile.log"
mapfile -t extracted < <(find "$XDG_CONFIG_HOME" -type f -name zero-layout.json)
test "${#extracted[@]}" -eq 1
test "${before[0]}" = "${extracted[0]}"
echo PHASE9_DEFAULT_PACKAGED_PROFILE_PATH_VERIFIED
