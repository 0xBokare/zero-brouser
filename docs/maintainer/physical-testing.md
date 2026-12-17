# Physical acceptance — not tested

Target: Kali Linux x64, Intel Core i3-4130, 8 GB RAM, SSD. Use [exact candidate](../release/current-candidate.md) and [original procedure](../physical-acceptance-phase-10.3.md). Download complete ZIP, verify SHA256SUMS and expected SHA-256 from independent candidate record. Record artifact and source SHA, date, OS/kernel, desktop, X11/Wayland, scaling, CPU/RAM, storage and printer model. Do not run as root, bypass sandbox or install unreviewed dependencies.

Use a disposable non-root profile, preserve/backup the original profile; migrate and roll back only on a copy. Test ordinary AppImage/FUSE launch, then extracted AppImage fallback; record actual failures without weakening sandbox. Serve harmless fixtures from a local folder using python3 -m http.server 8765 --bind 127.0.0.1. Use [print fixture](../../demo/print-acceptance.html) and existing demo pages. Avoid personal data.

| ID | Task / observable expected result | Status |
|---|---|---|
| P01 | Verify digest, launch AppImage, extracted fallback if needed, sandbox and exit | Not tested |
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
