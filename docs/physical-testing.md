# Physical and accessibility acceptance

Status: **pending maintainer evidence**. Target Kali Linux x64, Intel Core i3-4130, 8 GB RAM, SSD. Record exact SHA, candidate checksum, OS/kernel, desktop, X11/Wayland, GPU, screen scaling, monitor layout and available RAM. Use an ordinary non-root account. Never use --no-sandbox.

## Procedure

1. Retrieve exact CI candidate and SHA256SUMS; verify bytes with sha256sum -c SHA256SUMS. Save the prior approved candidate.
2. Close all browser processes. Identify the existing profile using documented stable identity, make an offline permission-preserving backup to a private location, verify it, and test first with a disposable account/profile. Never overwrite an active profile or publish its contents. Restore only while all instances are closed.
3. chmod +x the AppImage, launch normally under FUSE; separately test --appimage-extract and squashfs-root/AppRun with sandbox enabled. If either fails, record error; do not disable the sandbox.
4. Test tabs, history, bookmarks, back/forward/stop/reload, search and suggestions, find next/previous, safe link menu, zoom/fullscreen, private isolation, intentional download/popup/permission restrictions and recovery. Try ordinary public pages without accounts; record site/feature failures separately from connectivity.
5. Inspect launcher, toolbar, approved owl, About, terminal welcome and exact 0xO > prompt. Drag/resize docked and floating workspace and terminal independently; close each and check full viewport restoration. Repeat at different DPI/scaling and monitor positions.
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
