# Browser interface

Fresh profiles open the minimal new-tab page, with developer tools hidden. Enter an HTTP(S) address or search using the configured engine. Ctrl+L selects the address. History/bookmark suggestions are local, keyboard-selectable, and absent in private mode. Enter navigates; Escape restores the committed URL. Click the connection icon for the observed completed-navigation state; HTTPS is not a guarantee that a site is trustworthy. Invalid TLS is still blocked.

Tabs have bounded favicons when available, generic icons otherwise, keyboard switching, and drag ordering. Ctrl+T opens a tab; Ctrl+W closes the active tab. The native browser menu includes history, bookmarks, settings, help, zoom and tool controls. Back/forward/reload and stop-loading use the actual active tab state. New tab shortcuts are local bookmarks, never suggestions from a third party.

Use Ctrl+Shift+E for workspace and Ctrl+backtick for terminal. F6 moves between address and terminal where available. See [workspace management](workspace-management.md), [clipboard behavior](clipboard-behavior.md), and [Phase 8 qualification](phase-8.md). Physical platform and browser-compatibility limitations remain.

## Phase 10.1
Compact download toolbar indicator, Ctrl+J/menu, compact and expanded download list; actual status and available actions only. Site information shows origin, connection, limited permission and root cookie count; exact-origin storage deletion requires native confirmation. Settings startup mode and current website permission controls. Ctrl+Tab/Shift+Tab cycle, Ctrl+Shift+T reopens eligible normal root, Ctrl+H library, Ctrl+D bookmark, F11 native window fullscreen, existing find/zoom/workspace/terminal shortcuts preserved. Active audible/muted tab uses Chromium state; background badge informational. No decorative placeholder controls. Existing native floating/docked layout and bowl > prompt preserved.

## Phase 11 adaptive workspace
The browser menu now offers layout presets and new panel groups. Float uses a native embedded view; Detach creates a native tool window. See [workspace layout](workspace-layout.md).

![Browser-only native interface](assets/screenshots/browser-overview.webp)

![Developer preset](assets/screenshots/developer-layout.webp)
