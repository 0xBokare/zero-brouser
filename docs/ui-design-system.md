# Phase 11 interface system — Graphite Dark

System-native sans-serif UI, local monospace terminal fonts, compact toolbars, neutral selections, restrained borders. The Chromium page remains a separate native WebContentsView.

| Token | Dark value |
|---|---|
| Application | #111318 |
| Workspace | #171A20 |
| Raised | #1E222A |
| Hover | #242933 |
| Selected | #292E38 |
| Border | #303640 |
| Primary text | #E6E8EC |
| Secondary and muted | #9CA3AF |
| Accent and success | #76C7A5 |
| Focus and information | #8CB4F5 |
| Warning | #E4B66A |
| Error | #F08080 |

The proposed muted #858D9A was lightened because contrast against selected surface was 4.07:1. Calculated minimum contrasts across five dark surfaces: primary 11.10:1, secondary 5.36:1, focus 6.46:1, accent 6.80:1, warning 7.26:1, error 5.26:1. Decorative borders are not the sole indicator of focus. These values do not certify all rendered controls or light theme.

UI defaults near 13px; terminal size is configurable. Shared tokens live in src/renderer/styles/theme.css. Prefer a single panel title, contextual actions, accessible names and visible focus. No external fonts or copied assets.

See [workspace layout](workspace-layout.md), [audit](phase-11-ui-audit.md), and [testing](testing.md). Phase 11 remains a draft.

## Native implementation reference

![Graphite developer preset](assets/screenshots/developer-layout.webp)

![Native floating panels](assets/screenshots/floating-both.webp)

See [verified gallery and source hashes](assets/screenshots/README.md).
