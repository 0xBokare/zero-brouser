# Phase 11 UI audit

Base 214981e3753c98e0c8031b8117390eabebcab821, phase-10.5/final-closure (stacked PR #15). Source inspected using connected GitHub; local checkout blocked by DNS. Real Electron tests execute in GitHub Actions.

| Finding | Component | Change |
|---|---|---|
| Duplicate terminal title, banner and permanent search/shortcut rows | App.tsx, TerminalPanel.tsx | Single title, contextual actions and on-demand search |
| Neon accents | theme.css | Graphite neutral selection |
| Crowded navigation | App.tsx | Compact tool selector |
| Restricted placement | App.tsx, layout.cjs | Independent edge placement and presets |
| Floating meant native child window | layout.cjs, overlay.cjs, main.cjs | Separate embedded native overlay and detached window; preserve sandbox |
| Cross-window terminal recreation | TerminalPanel.tsx, terminal-transfer.cjs, terminal-journal.cjs, terminal-snapshot.cjs | Same-instance dock-to-dock; bounded scoped handoff, sequenced results and snapshot broker |
| Repeated tool headings | Workflows, Network, Security and other panels | Compact headings/actions, resizable network details |

Research: [VS Code](https://code.visualstudio.com/docs/configure/custom-layout), [terminal appearance](https://code.visualstudio.com/docs/terminal/appearance), [terminal basics](https://code.visualstudio.com/docs/terminal/basics), [DevTools](https://developer.chrome.com/docs/devtools/customize), [JetBrains](https://www.jetbrains.com/help/idea/viewing-modes.html), [Dockview](https://dockview.dev/docs/), [floating groups](https://dockview.dev/docs/core/groups/floatingGroups/), [popouts](https://dockview.dev/docs/core/groups/popoutGroups/), [minimalism](https://www.nngroup.com/articles/aesthetic-minimalist-design/), [Electron security](https://www.electronjs.org/docs/latest/tutorial/security), [WCAG](https://www.w3.org/TR/WCAG22/).

Existing layout implementation was extended without a new dependency. Dockview alone would not solve native surface layering or cross-renderer state transfer. No claim of equivalent docking is made.

[Before diagnostics](https://github.com/0xBokare/zero-brouser/actions/runs/49994890360/artifacts/17088387429) and [after diagnostics at 8b10202](https://github.com/0xBokare/zero-brouser/actions/runs/49995779203/artifacts/17089173787) contain genuine native CI screenshots. Individual images were not retrieved for visual comparison; complete visual acceptance is open.

Advanced composition adds four bounded auxiliary groups, center tabs, real native sibling overlays, detached group windows, independent split sizes and merge previews. These are intentionally resource-bounded; Elements remains primary, terminal separate, and main-only tools cannot be external. Full visual/physical accessibility acceptance is not inferred from synthetic tests.

## Verified after screenshots

![Native split workspace](assets/screenshots/split-groups.webp)

![Native embedded floating views](assets/screenshots/floating-both.webp)

The [updated gallery](assets/screenshots/README.md) contains actual captures at 7d66014 from fully successful CI 50012643786. Original PNGs were retrieved and reviewed; selected views were checked at full size and unused black desktop margins removed. This does not substitute for physical visual acceptance.
