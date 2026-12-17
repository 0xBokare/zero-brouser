# Workspace management

See [Phase 11 workspace layout](workspace-layout.md) for placement, presets, keyboard alternatives and limitations. Primary workspace and terminal groups start hidden on fresh profiles. Expanding the workspace or maximizing the terminal deliberately hides the native page; page interaction authority is revoked when it is not visible.

Up to four additional tabbed tool groups can use split, center, floating or detached placement (subject to tool restrictions). Library, Settings and Help remain main-window views. Embedded floating panels are native WebContentsView siblings, not CSS overlays. Detached tools use trusted sandboxed local BrowserWindows and native title bars. Close or reattach to release their renderers. Existing role, document and clipboard checks remain in force.

![Docked split tool groups](assets/screenshots/split-groups.webp)

[Complete screenshot gallery](assets/screenshots/README.md).
