# Terminal

The terminal prompt is `0xO >`. It is a browser command interface, not a shell. Open/close with Ctrl+backtick. Type `help` or `help "page scan"`; Tab completion is derived from registry and scoped IDs. The Help workspace inserts commands without executing them. Enter executes; use quoted multiword arguments. Raw sensitive arguments are masked, not retained as history. Private history is disabled.

Ctrl+C requests cancellation; Ctrl+L clears terminal; Ctrl+Shift+C/V copy/paste selection/bounded text, Ctrl+Shift+A selects output. F6/Escape can leave terminal where address field is available. A floating tool must be native-window and renderer focused for privileged clipboard access. An asynchronous context change causes denial, not stale data disclosure.

If BUSY or stale reference occurs, cancel and wait for drain, then rescan. Recovery is explicit and may dispose a target; see [command reference](../reference/terminal-commands.md) and [clipboard behavior](../clipboard-behavior.md).
