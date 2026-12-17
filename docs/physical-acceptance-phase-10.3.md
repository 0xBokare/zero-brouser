# Phase 10.3 — physical acceptance package (not tested)
Target Kali x64, i3-4130, 8 GB RAM, SSD. Download the latest verified complete internal candidate from phase-10.3.md, not the superseded 45.7.0 artifact. Check revision, expected hash and unsigned status against CI, not only ZIP metadata. Extract ZIP in a new local folder.

```bash
sha256sum -c SHA256SUMS
sha256sum 0xOwl-0.0.1-linux-x64.AppImage
uname -sr; printf '%s\n' "$XDG_SESSION_TYPE"
lscpu; free -h; df -h .
chmod +x 0xOwl-0.0.1-linux-x64.AppImage
profile=$(mktemp -d "$HOME/.owl-physical-test.XXXXXX")
chmod 700 "$profile"
./0xOwl-0.0.1-linux-x64.AppImage --user-data-dir="$profile"
```

Never launch with sudo or --no-sandbox. Quit other instances first; confirm profile actually used (look for created files). If FUSE launch fails, check `ls -l /dev/fuse`, `ldconfig -p | grep libfuse`, record exact error, consult distro packages. Extract in a separate empty directory with verified executable only: `./0xOwl-0.0.1-linux-x64.AppImage --appimage-extract`, then `./squashfs-root/AppRun --user-data-dir="$profile"`. If sandbox fails, stop, report, never bypass. Profile backup: confirm actual old path (legacy zero-brouser/Zero Brouser names), close all processes, set `old` to actual directory, `backup=$(mktemp -d "$HOME/.owl-profile-backup.XXXXXX")`; `cp -a -- "$old/." "$backup/"`; preserve backup privately, test migration on an additional copy only. Rollback: close new version, discard only test copy if desired, launch prior verified binary against original unchanged path or separate backup copy, never overwrite original. Do not upload profiles or cookies.

Run local synthetic fixtures and ordinary non-sensitive sites. All rows Not tested. L01 FUSE; L02 extracted launch; B01 navigation/tabs/find/zoom; B02 downloads/upload/drag-drop; B03 PDF/media/fullscreen; B04 private/site info; D01 camera/mic deny (positive capture explicitly deferred); D02 location deny (positive geolocation explicitly deferred); P01 native cancellation and actual physical print; T01 terminal/automation/workflows; T02 clipboard/security/network/extensions; T03 dock/float drag/resize; A01 keyboard/focus/4 dimensions; A02 X11/Wayland/Orca/scaling; R01 migration/rollback; S01 startup/idle/1/5/10 tabs/shutdown. See detailed Phase 10.2 checklist.

Measure idle and workload on same device, exact elapsed time and consistent intervals. `ps -eo pid,ppid,comm,rss,%cpu --sort=-rss` (identify only app process tree, redact unrelated processes), `pidstat -p PID 1 10` if sysstat available, `free -m`; record process-tree RSS/CPU, initial/after 1/5/10 tabs, after close/15s idle. Aggregate RSS can double-count shared pages; not proof of leak absence. Record startup stopwatch and graceful shutdown. Do not include usernames, host IDs, secrets, URLs with tokens, camera images or printer identifiers.

Bug report: ID/date; candidate source SHA + AppImage SHA256; OS/kernel/session/display scaling; hardware; fixture steps; expected/actual; repeat count; severity; sanitized screenshot/log; Pass/Fail/Not tested/Blocked; workaround. Maintainer signs each result and explicitly accepts or rejects, never inferred.

Maintainer decision recorded 2026-12-17 (0xBokare): camera, microphone and geolocation are explicitly deferred for the first alpha of 0xOwl 0.0.1. Production access remains denied in normal and private sessions; no provider, credentials, synthetic devices or coordinates are enabled. This is a scope decision, not positive-device qualification or a waiver of denial regressions. Reopening requires separate approval and safe lifecycle qualification. No authorization to merge, rename, sign, attest, tag or publish.
