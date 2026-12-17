# System requirements

0xOwl 0.0.1 targets Linux x64. Automated native qualification runs on Ubuntu 24.04 GitHub-hosted runners with X11/Xvfb and a window manager. Physical Kali, Debian, native FUSE and Wayland are not yet qualified. Windows/macOS are deferred.

| Component | Requirement |
|---|---|
| Source build | Patched Node 22 (22.13+ documented), npm, Git and graphical Linux session |
| Native runtime | Electron/Chromium system libraries, usable sandbox, ordinary user |
| Packaging | Linux x64, network access to pinned inputs, build utilities; see [packaging](../developer-guide/packaging.md) |
| Native tests | X11 or Xvfb/window manager, xdotool, native dialog utilities and isolated fixtures; printing tests additionally use virtual CUPS |
| Device resources | No supported minimum claimed; physical i3-4130 / 8 GB target awaits measured acceptance |

Never launch as root or use sandbox-disabling flags. Source and packaged builds preserve legacy profile paths. See [Linux sandbox](../linux-sandbox.md), [physical acceptance](../physical-acceptance-phase-10.3.md).
