# Zero Brouser interface system

Phase 8 uses a compact browser chrome, with restrained neutral surfaces, existing dark/light themes, original Zero identity and inline SVG icons. Native window decorations and native menus follow the desktop environment. The main viewport is a distinct native surface, not a CSS layer. Browser-only state has no permanent developer rail or console.

- Tab strip: favicon or generic fallback, title, active and loading state, explicit close and new-tab controls, arrow-key switching, drag reorder.
- Navigation: back/forward/reload-or-stop, address/search, connection information, bookmark, extensions, workspace, terminal and native menu. Buttons have accessible labels and titles.
- Tool headers: independent close, dock/float, left/right dock and expand controls; terminal also supports a larger dock size. Tool views use dense rows, explicit actions and restrained borders.
- Resize handles are keyboard-adjustable. Native floating windows have operating-system title bars and resize borders.
- Local suggestions occupy shell space rather than overlapping the native page. No remote suggestion request is made.
- Native approval dialogs show origin, action and scope. Reviewed sessions show expiry, remaining actions and revocation.

The implemented design is subject to native screenshot and accessibility validation; no external browser assets, proprietary branding or complete screen-reader certification are claimed.
