# Physical acceptance — partial smoke test

Target: Kali Linux x64, Intel Core i3-4130, 8 GB RAM, SSD. Use [exact candidate](../release/current-candidate.md) and [original procedure](../physical-acceptance-phase-10.3.md). Download complete ZIP, verify SHA256SUMS and expected SHA-256 from independent candidate record. Record artifact and source SHA, date, OS/kernel, desktop, X11/Wayland, scaling, CPU/RAM, storage and printer model. Do not run as root, bypass sandbox or install unreviewed dependencies.

Use a disposable non-root profile, preserve/backup the original profile; migrate and roll back only on a copy. Test ordinary AppImage/FUSE launch, then extracted AppImage fallback; record actual failures without weakening sandbox. Serve harmless fixtures from a local folder using python3 -m http.server 8765 --bind 127.0.0.1. Use [print fixture](../../demo/print-acceptance.html) and existing demo pages. Avoid personal data.

| ID | Task / observable expected result | Status |
|---|---|---|
| P01 | Verify digest, launch AppImage, extracted fallback if needed, sandbox and exit | Partial — basic AppImage use reported; digest, exact build, launch mode and sandbox/exit evidence not supplied |
| P02 | Tabs/address/navigation, history/bookmarks, back/forward, private isolation and restore | Not tested |
| P03 | Download and upload with explicit approval, cancel, file chooser, safe destination | Not tested |
| P04 | Clipboard and native keyboard/mouse, resize, drag, dock/floating terminal and panels | Not tested |
| P05 | Scan/target/inspect, reviewed workflow and extension, dataset CSV/JSON, network redaction | Not tested |
| P06 | PDF viewer, actual physical print of Unicode/table/marker, native cancel; compare direct PDF | Not tested |
| P07 | Website notifications decisions and device denial, stale approvals and session isolation | Not tested |
| P08 | Keyboard-only task completion, visible focus, contrast, reduced motion, scaling, actual Orca speech | Not tested |
| P09 | Restart/restore, profile migration and rollback, preserved original profile | Not tested |
| P10 | Cold/warm startup, responsiveness, CPU/RAM under normal use, 30 minute repeated workload, shutdown | Not tested |

For each ID record expected, actual, pass/fail/blocked, exact revision/hash, reproduction steps, duration and sanitized screenshot/log. For P06 retain actual page/photo and printer settings; virtual CUPS does not qualify physical output. P07 verify denial, do not enable camera/microphone/geolocation. Report unexpected behavior; stop if sandbox or privacy boundary fails. No fabricated acceptance. Sign/date the result and explicitly state the scope of approval.

## Phase 11 additional physical qualification

Use the exact Phase 11 [development build](https://github.com/0xBokare/zero-brouser/actions/runs/50015921773/artifacts/17099286016) at `bc71c73bba7e8721b19c4cc5bab273d6203526c3`, verifying its supplied checksums. Record the actual chosen build and environment. Repeat P01–P10 and the following; these are **not tested on physical hardware**.

| ID | Expected observable result | Status |
|---|---|---|
| P11 | Dock both primary groups to every edge; drag and resize with keyboard and mouse, Escape cancels, native page remains correctly bounded | Not tested |
| P12 | Float terminal/inspector and auxiliary groups above the actual browser; clicks do not reach underlying page; move/resize, detach and reattach, recover page geometry | Not tested |
| P13 | Create four additional groups, merge, split, center and restore; persist placement across restart; check small windows for clipping | Not tested |
| P14 | Execute a harmless local wait command, move the active terminal, verify a single result; preserve input/output across hide/reopen and preset/native-close; private or stale document data must not reappear | Not tested |
| P15 | Repeat with X11 and Wayland when available, display scaling and a second monitor; remove/reconnect monitor and verify reachable detached windows | Not tested |
| P16 | Keyboard-only and actual Orca speech review of group tab selection, placement controls, overlays, terminal restoration, search, focus and reduced motion | Not tested |

Use the [native gallery](../assets/screenshots/README.md) for comparison, not as physical evidence. Record exact expected/actual, reproduction and sanitized evidence for each failure.

## Maintainer-reported smoke test — 2026-12-17

The maintainer reported testing the basics of the AppImage on their Linux system. This is a direct maintainer observation, not a remotely reproduced physical test. No exact tested SHA, artifact digest, OS/kernel version, display server, detailed task results, screenshots, timing, or physical printer output were supplied. Record P01 as partial; P02–P16 remain unverified individually. Do not infer complete physical acceptance or release authorization. Use the checklist above to record further evidence against the chosen artifact.

## Phase 12.2 physical Kali terminal parity (pending)

Use the exact verified unsigned candidate and record source revision/SHA-256, Linux kernel, session type and hardware. Do not use a root-launched browser. Test default Zsh (or actual account shell), Bash/Fish if installed, normal prompt/config/aliases, HOME/SHELL/PATH/locale and host executable resolution; no secrets in screenshots. Verify non-root id and controlling TTY; run filesystem commands outside the project, Python/Node/Git, venv activation and explicit Run File interpreter. Test nano/vim/top/less, keyboard navigation, Ctrl+C/D/Z/L/R, tab completion, multiline paste and copy/search, splits, pointer docking, center/edge/float/detach, partially typed input and running jobs across transfers. Test watcher/conflict/undo and trust revocation. For sudo password/denial/cancel use a disposable password-protected authorized environment; do not alter sudoers, record credentials or run apt installation on the maintainer's normal host as part of automated testing. Verify actual apt installation only with explicit disposable-environment authorization. Observe elevated cleanup and any warning. Record physical FUSE launch versus extracted launch, X11/Wayland, display scaling/monitor, idle/repeated workspace memory and actual shutdown. Independent review and release authorization remain separate.
