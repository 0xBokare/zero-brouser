# Phase 11 workspace layout

The browser starts with its native page occupying the available viewport. The primary workspace (Elements/DOM and other eligible tools) and terminal can independently dock left, right, top or bottom. Choose an edge in the header or drag the title toward the work-area edge; Escape cancels a pending drag. Splitters support pointer and keyboard resizing. Dock-to-dock terminal changes retain the existing xterm instance.

![Graphite developer preset](assets/screenshots/developer-layout.webp)

## Tabbed tool groups

Use Browser menu → Workspace layout → New panel group, or the plus control in the main workspace header. Up to four additional groups are supported to bound resource usage. Add available tools to a group, select tabs, close a tab, or split the active tab into a new group. Drag a group handle to an edge or center, or onto another group's header to merge its tabs. The trusted-chrome preview identifies the target. The placement selector is a keyboard-accessible alternative. Edge groups form horizontal or vertical splits; their separators change the space remaining for the real browser view. The center group includes a Page tab that restores the browser. Selecting a center tool hides the actual native page; existing page-visibility safety rules cancel or pause operations where required.

![Independent split groups](assets/screenshots/split-groups.webp)

![Center workspace with tool tabs](assets/screenshots/center-group.webp)

Tool membership is unique. Elements/DOM remains in the primary workspace; terminal is its own independent group. Library, Settings and Help can be docked/centered but cannot float or detach. Other auxiliary groups support edge, center, Float (overlay), and Detach. Workflow preparation or recording requested from an external group opens the primary inspector and prefills the terminal for explicit review/submission rather than granting that group main-only privileges.

## Floating and detached views

Float in window creates a separate trusted, sandboxed WebContentsView above the real native Chromium guest, not a CSS element pretending to cover it. The view reserves no extra page area. It is clipped to the available viewport, raised on focus/tab changes, and hidden when the viewport cannot safely contain it. Drag the floating title or corner handle to commit position/size on release; arrow keys move or resize, Shift increases the step, and Escape cancels. The separate native Detach action creates a BrowserWindow. Return to dock reattaches the group; closing releases its native renderer. External group placement menus also return to the dock/center or change between embedded and detached modes. Saved native window rectangles use monitor work areas; removed-display recovery reclamps detached windows.

![Native in-window floating workspace and terminal](assets/screenshots/floating-both.webp)

![Independently floating auxiliary group](assets/screenshots/floating-group.webp)

## Presets and persistence

The native menu provides Browser, Developer, Security and Automation presets and Save custom layout, Restore custom layout, Reset layout. The bounded versioned schema migrates older layouts, validates unique group membership and one center group, and stores edges, sizes, tabs, active tool and native rectangles. No terminal output, credentials, network payloads or browsing data are written to layout metadata.

## Terminal continuity and limits

Normal-tab placement changes stage a same-document, memory-only handoff of bounded plain-text scrollback, unsent input, cursor and result sequence. Explicit placement, toolbar/preset changes, custom restore and native detached close use a focused-owner transfer or one-time snapshot request; hide/reopen can recover for five minutes. Handoffs to another visible owner expire after 15 seconds. The result journal relays up to eight bounded results for five minutes; a context switch clears retained state. Running terminal commands can complete in the destination without changing command authorization; existing safety cancellation, recovery and navigation rules still apply. Private tabs do not transfer state. A missing/unresponsive renderer snapshot falls back to moving without preserving its buffer; terminal colors, selection, search decorations and arbitrary tool component state are not serialized. This is not an unrestricted OS shell.

![Native detached terminal after command handoff](assets/screenshots/detached-terminal.webp)

For capture provenance and additional views, see the [native gallery](assets/screenshots/README.md).

See [architecture](architecture.md), [threat model](threat-model.md), and [testing](testing.md) for exact-revision evidence. Physical multi-monitor, Wayland, assistive-technology and independent visual/security acceptance remain open.

## Qualification record
The complete native layout suite, including terminal preset/native-close snapshots and independent group overlays, passed at `bc71c73` in both [push CI](https://github.com/0xBokare/zero-brouser/actions/runs/50015921773) and [PR CI](https://github.com/0xBokare/zero-brouser/actions/runs/50015930317). The [maintainer checklist](maintainer/physical-testing.md) identifies physical and independent acceptance still needed.

## Phase 12 local tools
The primary terminal selector switches between the existing browser console and real system sessions. Process identity belongs to the main process, independent of the renderer. Four-edge docking, maximize, embedded floating and native detached placement are reused. Phase 12.1 adds center placement through the placement selector and main-owned native terminal session groups. Split an existing multi-session group, move sessions, resize separators, maximize/restore or collapse empty groups. The center terminal replaces the browser page area without replacing native guest ownership; edge, overlay and detached controls remain distinct. Native group direction is shared, and cross-owner remount uses bounded ANSI replay rather than an exact emulator snapshot. Console and System Terminal remain separate modes. See [acceptance](phase12-acceptance.md). Project is a main-only dockable/expandable tool; it cannot be moved into external tool windows. See [native terminal](native-terminal.md) and [local project](project-workspace.md).
