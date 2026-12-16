# Physical acceptance — maintainer procedure

Target Kali Linux x64, i3-4130, 8 GB, SSD. All rows start NOT TESTED. Use the exact candidate checksum and revision supplied by CI; Phase 10.1 artifact is historical. Do not test on the only profile. Do not use --no-sandbox or sudo to launch.

1. Retrieve candidate ZIP and SHA256SUMS; compare with release manifest/build information and run sha256sum -c SHA256SUMS. Record revision and distro/kernel, echo "$XDG_SESSION_TYPE", free -h, lscpu. Redact host/user identifiers.
2. Quit the old app and confirm no process still uses its profile. Identify actual profile path from prior upgrade/rollback docs; make offline copy to a protected backup; do not change the original. Test a disposable profile using the documented supported option or an isolated OS user. Verify upgrade/rollback only on a copy.
3. chmod +x the verified AppImage; launch as ordinary user. Separately test native FUSE and --appimage-extract then squashfs-root/AppRun. Never disable sandbox; document errors.
4. Use synthetic pages/files and non-sensitive public sites. Never record real camera frames, exact location or credentials. If a device is unavailable mark NOT TESTED; if unsupported/denied document BLOCKED and expected safe behavior. Stop if unexpected permission/capture or profile loss occurs.

| ID | Expected behavior | Actual | Status | Evidence/defect |
|---|---|---|---|---|
| L01 | FUSE ordinary user launch; sandbox retained | | NOT TESTED | |
| L02 | Extracted launch; icon, launcher, controls, shutdown | | NOT TESTED | |
| B01 | Multiple sites, back/forward/reload, omnibox, tabs | | NOT TESTED | |
| B02 | Download, upload, drag/drop, PDF, find/zoom | | NOT TESTED | |
| B03 | Audio/video, fullscreen, history/bookmarks, restore | | NOT TESTED | |
| B04 | Site info, private data isolation | | NOT TESTED | |
| D01 | Camera/mic/combined, visible use, revoke, disconnect | | NOT TESTED | |
| D02 | Real location provider and revoke/timeout | | NOT TESTED | |
| P01 | Page/PDF dialog cancel and actual physical output | | NOT TESTED | |
| T01 | Terminal 0xO >, scan, select, extract, workflows | | NOT TESTED | |
| T02 | Network/security/extensions; clipboard; approvals | | NOT TESTED | |
| T03 | Dock/float workspace and terminal, actual drag/resize | | NOT TESTED | |
| A01 | Keyboard/focus/Escape, 1024x768, 1280x720, 1366x768, 1920x1080 | | NOT TESTED | |
| A02 | X11/Wayland/scaling/multi-monitor/Orca as available | | NOT TESTED | |
| R01 | Existing profile copy, upgrade, rollback | | NOT TESTED | |
| S01 | Cold/warm launch, idle CPU, 1/5/10 tabs, repeated close, idle recovery | | NOT TESTED | |

For each row record date, exact SHA, artifact checksum, OS/session type, actual observations, Pass/Fail/Not Tested/Blocked and sanitized evidence. Measure startup with a stopwatch from process launch to usable chrome; collect process-tree RSS and CPU at consistent idle intervals; do not conflate aggregate RSS with unique memory or claim leak-free. Repeat with fixed tabs and record idle recovery. A separate maintainer sign-off is required.
