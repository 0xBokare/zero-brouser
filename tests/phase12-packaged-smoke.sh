#!/usr/bin/env bash
# Exercise the extracted AppImage's actual UI using X11, without debugging ports or privileged test APIs.
set -euo pipefail
binary="$1"
label="${2:-phase12-packaged}"
test -x "$binary"
profile=$(mktemp -d)
mkdir -p test-diagnostics
log="test-diagnostics/$label.log"
openbox >/tmp/owl-phase12-packaged-wm.log 2>&1 &
wm=$!
pid=""
cleanup() {
  if [ -n "$pid" ]; then kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true; fi
  kill "$wm" 2>/dev/null || true
  rm -rf "$profile"
}
trap cleanup EXIT
for i in $(seq 1 50); do if wmctrl -m >/dev/null 2>&1; then break; fi; sleep .1; done
wmctrl -m
"$binary" --user-data-dir="$profile" > "$log" 2>&1 &
pid=$!
window=""
for i in $(seq 1 150); do
  kill -0 "$pid"
  window=$(wmctrl -lp | awk -v pid="$pid" '$3 == pid && /0xOwl/ {print $1; exit}')
  [ -z "$window" ] || break
  sleep .1
done
test -n "$window"
if tr '\0' '\n' < "/proc/$pid/cmdline" | grep -Fxq -- '--no-sandbox'; then exit 1; fi
wmctrl -ir "$window" -e 0,30,30,1366,900
wmctrl -ia "$window"
sleep 2
# Terminal is initially hidden in a fresh profile. Use the ordinary chrome shortcut.
xdotool key ctrl+l ctrl+grave
sleep 2
geometry=$(xdotool getwindowgeometry --shell "$window")
width=$(sed -n 's/^WIDTH=//p' <<<"$geometry")
height=$(sed -n 's/^HEIGHT=//p' <<<"$geometry")
test "$width" -ge 1200
test "$height" -ge 800
scrot -o "test-diagnostics/$label-console.png"
# Profile selector lies in the console header near the right; bottom dock defaults to 230px.
xdotool mousemove --window "$window" "$((width-265))" "$((height-235))" click 1 key End Return
sleep 1
scrot -o "test-diagnostics/$label-system-selection.png"
# New session button follows the two profile/session selectors in the native header.
node tests/native-browser-dialog.cjs 'Native local execution' allow &
dialog=$!
xdotool mousemove --window "$window" 355 "$((height-195))" click 1
wait "$dialog"
sleep 2
marker="$profile/phase12-shell-proof.txt"
xdotool type --delay 10 --clearmodifiers "test -t 0 && test -t 1 && test \"\$(id -u)\" -ne 0 && test -z \"\$APPDIR\" && test \"\$TERM\" = xterm-256color && command -v apt dpkg python3 node git && apt --version && dpkg --print-architecture && python3 --version && node --version && printf '%s\\n' PHASE12_PACKAGED_OK > '$marker'; cat '$marker'"
xdotool key Return
for i in $(seq 1 100); do if [ -f "$marker" ] && grep -Fxq PHASE12_PACKAGED_OK "$marker"; then break; fi; sleep .1; done
grep -Fx PHASE12_PACKAGED_OK "$marker"
sleep 1
scrot -o "test-diagnostics/$label-terminal.png"
wmctrl -ic "$window"
for i in $(seq 1 150); do
  if ! kill -0 "$pid" 2>/dev/null; then
    wait "$pid"; pid=""
    grep -q 'SHUTDOWN_STAGE drained' "$log"
    grep -q 'SHUTDOWN_STAGE window-closed' "$log"
    echo 'PHASE12_PACKAGED_PTY_PASS'
    exit 0
  fi
  sleep .1
done
cat "$log"
exit 1
