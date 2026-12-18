# Terminal reference

The maintained [complete command reference](reference/terminal-commands.md) lists all 126 registered names and argument ranges from the verified Phase 10.3 source. Use the [terminal guide](user-guide/terminal.md) for shortcuts and practical usage. The old phase-by-phase reference is preserved in [Git history](https://github.com/0xBokare/zero-brouser/blob/f68ac8bc91ccbbd38c760f28abd06f7789fcc7c9/docs/terminal-reference.md); do not use historical availability statements as current instructions.

## Phase 11 appearance
One Terminal header and short help hint; prompt remains `bowl >`. Ctrl+Shift+F opens search; previous/next and Escape are supported; match counts are absent. Contextual actions replace the permanent shortcuts row. Docked edge changes retain xterm; normal-tab embedded, detached, docked and hidden transitions use a bounded plain-text handoff plus document-scoped result relay. Layout actions and native close request a snapshot from the exact terminal owner. Private/recovering targets, unavailable renderers and terminal formatting remain limited. No unrestricted OS shell. See [workspace layout](workspace-layout.md).

## Phase 12: two separate terminal modes
All commands above belong to the Bowl Console, not Bash. For ordinary OS commands, choose System Terminal and create an installed shell/interpreter session. Local execution does not automatically acquire access to a browser tab. See [native terminal](native-terminal.md) and [profiles](terminal-profiles.md).
