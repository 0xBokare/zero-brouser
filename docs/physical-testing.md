# Physical and accessibility acceptance

Status: **pending maintainer evidence**. Target Kali Linux x64, Intel Core i3-4130, 8 GB RAM, SSD. Record exact SHA, candidate checksum, OS/kernel, desktop, X11/Wayland, GPU, screen scaling, monitor layout and available RAM. Use an ordinary non-root account. Never use --no-sandbox.

## Procedure

1. Retrieve exact CI candidate and SHA256SUMS; verify bytes with sha256sum -c SHA256SUMS. Save the prior approved candidate.
2. Close all browser processes. Identify the existing profile using documented stable identity, make an offline permission-preserving backup to a private location, verify it, and test first with a disposable account/profile. Never overwrite an active profile or publish its contents. Restore only while all instances are closed.
3. chmod +x the AppImage, launch normally under FUSE; separately test --appimage-extract and squashfs-root/AppRun with sandbox enabled. If either fails, record error; do not disable the sandbox.
4. Test tabs, history, bookmarks, back/forward/stop/reload, search and suggestions, find next/previous, safe link menu, zoom/fullscreen, private isolation, intentional download/popup/permission restrictions and recovery. Try ordinary public pages without accounts; record site/feature failures separately from connectivity.
5. Inspect launcher, toolbar, overhead Bowl symbol, About, terminal welcome and exact bowl > prompt. Drag/resize docked and floating workspace and terminal independently; close each and check full viewport restoration. Repeat at different DPI/scaling and monitor positions.
6. Test keyboard-only tab order, focus ring, Escape and shortcuts, labels, screen reader announcements, contrast and zoom. Record actual screen reader/desktop/version, do not infer compliance.
7. With synthetic markers test copy/cut/paste/select-all in native page and context menu, omnibox, workflow/script editor, dataset, element/DOM inspector, docked/floating terminal and after docking, undocking and switching focus. Compare bytes and destination; do not log actual clipboard content.
8. Measure fresh/warm startup, idle CPU/RAM, one/multiple tabs, each dock/float, close tools/tabs, repeated scan/extraction/workflow/navigation, shutdown. Record process counts and actual hardware, run sustained browsing and repeat after upgrade/rollback. No leak-free claim from short runs.
9. Repeat applicable steps under X11 and Wayland. Record PASS/FAIL/NOT TESTED per step, sanitized evidence and defects. Maintainer explicitly signs acceptance only after blockers are resolved.

## Bug report

- Candidate SHA/checksum, OS/kernel, desktop/session, hardware, scaling/monitors
- Feature and reproducibility (always/intermittent)
- Preconditions, numbered reproduction, expected vs actual behavior
- Severity and workaround (never a security bypass)
- Sanitized screenshots/log excerpt; redact URLs, credentials, profile and clipboard data
- Regression from previous candidate? Test result after rollback?

Security-sensitive reports follow SECURITY.md rather than public issues.

## Phase 10.1 maintainer acceptance (pending)
Verify downloaded candidate SHA256SUMS and source revision, ordinary non-root native FUSE and extracted sandboxed launch. Back up existing profile offline; disposable profile first. Navigate ordinary public sites without sensitive accounts. Save benign sample files, cancel slow transfers, pause/resume, duplicate path refusal, private download record isolation and persisted explicit file. Use synthetic .txt files for single/multiple native upload, cancel and optional drag/drop; compare actual bytes at a controlled server. Test site notification prompt/reset, denied unsupported devices, exact storage deletion on disposable origins; do not test personal data. Toggle opt-in root-only startup, close/restart, private/query/path exclusion, disable and clear; verify no workflow approvals restored. Test controlled PDF fallback/viewer only where supported, WAV/WebM and ordinary audio/video, F11, native menus and all shortcuts, clipboard, window docking/floating, scaling/monitors/accessibility. Measure cold/warm, idle CPU/RAM, 1/5/10 tabs, downloads/media/restoration, repeated cycles, after-close and shutdown on physical i3-4130/8GB Kali. Verify backup/rollback. Report exact candidate SHA, OS/kernel/desktop/X11/Wayland, hardware, test, PASS/FAIL/NOT TESTED, expected/actual, reproduction, sanitized screenshot, peak/idle samples, rollback. No physical acceptance until maintainer supplies results.

Follow-up: test multiple selection in real chooser, private upload with synthetic bytes, origin reset and private closure, repeated download batches with process/working-set samples. Test drag/drop and embedded PDF independently, report unsupported behavior without changing sandbox or enabling broad plugins. Do not use personal files or real credentials.
