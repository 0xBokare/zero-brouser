# Troubleshooting

Use the exact [verified candidate](release/current-candidate.md) or an explicitly reviewed source revision. Do not disable the sandbox or certificate validation to work around problems.

| Symptom | Safe action |
|---|---|
| Launch fails / sandbox initialization | Use ordinary non-root session and supported distro sandbox configuration; inspect exact error; see [Linux sandbox](linux-sandbox.md) |
| Native FUSE failure | Verify digest and follow [installation/extracted launch](getting-started/installation.md); record OS/session and error |
| Profile lock | Close existing instance; use a fresh disposable profile, never delete another process's lock while it runs |
| Stale/ambiguous reference | Rescan active supported frame, inspect actual candidate reference, review target |
| Busy/cancel pending | Stop, wait for drain; use reviewed tab recover only when necessary |
| Clipboard denied | Focus exact native tool and renderer; retry explicit action only after focus is restored |
| Missing print queue / PDF | Configure printer or choose reviewed Save page as PDF; no overwrite; CUPS Unicode limitations remain |
| Device/location request denied | Expected first-alpha restriction; no production override |
| Failed download | Review native Save As, exact document and destination; use eligible explicit Save Link As; never bypass unsafe path checks |
| CI native input failure | Inspect exact diagnostics and logs; do not replace trusted input with synthetic clicks or relax assertions |

Current runtime is Electron 45.8.0. Native CI uses the actual pinned binary, an isolated sandboxed graphical environment and native input tools. Physical Kali/FUSE/Wayland remain unqualified. Historical pointer-routing investigation and old runtime setup remain in [prior troubleshooting record](https://github.com/0xBokare/zero-brouser/blob/f68ac8bc91ccbbd38c760f28abd06f7789fcc7c9/docs/troubleshooting.md).

[Report a bug](https://github.com/0xBokare/zero-brouser/issues) with version, exact SHA/digest, OS, steps, sanitized evidence. See [security policy](../SECURITY.md) for private vulnerability reporting.

## Phase 11 layout
Use Reset layout in the browser menu to recover the default. Select an edge if dragging is inconvenient. Escape cancels a pending drag. Ctrl+Shift+F opens terminal search. Float in window and Detach are distinct native placements; use the placement selector or Return to dock if dragging is inconvenient. If a terminal is still restoring or a target is recovering, retry after it is ready. Normal-tab snapshots can preserve bounded plain text and input; private, stale, or unavailable renderers are not recoverable. Existing safety rules may cancel a running operation when the page is hidden or authorization revoked. Never disable sandboxing to work around native layering. See [workspace layout](workspace-layout.md).

## Phase 12 local development
If System Terminal is unavailable, verify Linux, /proc and /usr/bin/python3, and the packaged helper at resources/app.asar.unpacked/src/main/local/pty-helper.py. Do not disable Chromium sandboxing. Missing Node/Python/shell profiles require host installation, not automatic downloads. Restricted mode blocks launch until explicitly trusted. A file-change conflict requires Reload, Save As or manual reconciliation; do not override it blindly. Symlinks/special files/large or non-UTF-8 files are deliberately rejected. If a project folder is moved or replaced, close/reopen it through the native picker. Close app-owned terminal sessions before switching projects; detached daemons may need separate OS cleanup. See [native terminal](native-terminal.md), [file explorer](file-explorer.md), [workspace trust](workspace-trust.md).

For split groups, create another session in the same group before splitting. Focus the intended viewport before typing; use group/session selection if focus was lost. Use the placement selector to leave center, Restore groups to undo group maximize, and Return to dock from native windows. On a watcher warning use Refresh or reopen the project; external file changes never silently overwrite dirty buffers. Inspect disk, Keep local changes, explicit discard/reload or Save As are available. For Zsh first-use prompts follow the shell's interactive setup; do not disable OS security checks in production.

## Phase 12.2 system shell

Use System Terminal, not 0xOwl Console, for Linux commands. The default shell and explicitly selected profile are remembered. If a host command is absent, check command -v and the host PATH; install it only yourself via normal distribution tooling if desired. Do not launch Electron with sudo, change sudoers or bypass sandboxing. If sudo asks for a password, type it in the focused terminal; the OS controls echo and authentication. Do not screenshot credentials. An unconfirmed cleanup warning means inspect from an external terminal or process monitor before dismissing the record; restarting is disabled until addressed. If Run File reports interpreter identity changed, select and authorize it again. Activate virtual environments manually or explicitly select the absolute interpreter path. See [Kali quick start](native-terminal.md).

## Automation Server

If pairing expires or document changes, obtain a fresh code and approve again. OPERATION_BUSY means wait for current operation to drain, not retry writes. Use a visible normal tab and main frame; disable/re-enable if socket identity changed. See [server guide](automation-server.md).
