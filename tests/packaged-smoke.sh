#!/usr/bin/env bash
# Test the actual packaged executable, not the development Electron entry point.
set -euo pipefail
binary="$1"
test -x "$binary"
profile=$(mktemp -d)
mkdir -p test-diagnostics
openbox > /tmp/zero-packaged-openbox.log 2>&1 &
wm=$!
pid=""
cleanup() {
  if [ -n "$pid" ]; then kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true; fi
  kill "$wm" 2>/dev/null || true
  rm -rf "$profile"
}
trap cleanup EXIT
for i in $(seq 1 50); do if wmctrl -m >/dev/null 2>&1; then break; fi; sleep 0.1; done
wmctrl -m
label=$(basename "$binary")
log="test-diagnostics/packaged-launch-$label.log"
"$binary" --user-data-dir="$profile" > "$log" 2>&1 &
pid=$!
for i in $(seq 1 100); do
  kill -0 "$pid"
  window=$(wmctrl -lp | awk -v pid="$pid" '$3 == pid && /Bowl/ {print $1; exit}')
  if [[ -n "$window" ]]; then
    if tr '\0' '\n' < "/proc/$pid/cmdline" | grep -Fxq -- '--no-sandbox'; then
      echo 'Packaged browser launched without sandbox'; exit 1
    fi
    echo 'Packaged Bowl window observed'
    wmctrl -ia "$window"
    sleep 1
    kill -0 "$pid"
    scrot -o "test-diagnostics/bowl-packaged-launch-$label.png"
    wmctrl -ic "$window"
    for n in $(seq 1 200); do
      if ! kill -0 "$pid" 2>/dev/null; then
        wait "$pid"; pid=""
        grep -q 'SHUTDOWN_STAGE drained' "$log"
        grep -q 'SHUTDOWN_STAGE window-closed' "$log"
        if grep -q SHUTDOWN_FAILED "$log"; then cat "$log"; exit 1; fi
        echo 'PACKAGED_GRACEFUL_SHUTDOWN verified'
        exit 0
      fi
      sleep .1
    done
    cat "$log"; echo 'Packaged graceful shutdown timed out'; exit 1
  fi
  sleep 0.1
done
cat "$log"
echo 'Packaged window not observed'
exit 1
