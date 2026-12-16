# Terminal reference

Use `help` to see registry. Supported: open, back, forward, reload, stop, page scan [limit], page title/url/info, element list [offset] [limit], element info/highlight, click, double-click, fill, clear (element), check, uncheck, hover, focus, tab new/private/list/switch/close, extract text/links/images/table, version. UI-only clear (without argument), history; Ctrl+C requests cancellation while UI focused. Link extraction returns origins, image extraction returns metadata only. No unrestricted shell. `wait <target>` waits up to 10 seconds for an existing scanned element to become enabled and visible. It can be cancelled using stop. No exports, select, press or scrolling commands yet.

Results now contain operationId, tabId, documentId, scanGeneration and canonical command name. UI logs command names, not raw arguments. Field fills and checkbox changes verify observed values/state; click reports dispatch, not business success. Existing references stay long for safety; inspector has a filter and a reference-to-input control. All non-test mutating actions require approval, including loopback sites. No shell.

## Phase 2.2 xterm terminal

Prompt: username@zero[~]>. Tab completes registry command names, active snapshot references and tab IDs. Enter executes, Up/Down browses safe command-only history. Arguments are masked in the terminal input and never saved in history; unknown input is hidden. Ctrl+C requests cancellation (not reversal), Ctrl+L clears the terminal, Ctrl+Shift+C copies selected output, Ctrl+Shift+V pastes bounded plain text. Toolbar Copy/Paste, Find, Help and Cancel use the same APIs. Use help or help "page scan" for registry descriptions and examples. Scan output summarizes the count; inspect actual element details in the snapshot panel. Extracted data is displayed as sanitized plain text, but may contain confidential content. Full scoped references remain in use; no OS shell or arbitrary scripting. History, terminal output and private sessions are not written to a terminal log.

## Phase 3 command grammar (candidate)
Quote multiword arguments. Existing commands are preserved. The following are additions:

    page watch start
    page watch stop
    page watch status
    element refresh
    frame list
    frame select <frame-reference>
    frame reset
    element search "Submit"
    element filter role=button visible=true enabled=true offset=0 limit=50
    select <target> "Japan"
    press <target> Enter
    scroll up
    scroll down
    scroll top
    scroll bottom
    scroll to <target>
    wait visible "role=button;name=Submit" 5000
    wait enabled <target> 5000
    wait hidden <target> 5000
    wait exists <target> 5000
    wait text "Expected text" 5000
    wait url "https://example.com/" 5000
    extract element <target>
    data list
    data preview 0 20
    data filter <column> "substring"
    data sort <column> asc
    data deduplicate
    data columns <column> [column...]
    data clear
    export json
    export csv

Wait timeout is optional (default 10000 ms, allowed 100–30000); legacy wait <reference> remains. Role/name targets are exact, not selectors. Press allowlist: Enter, Tab, Escape, ArrowUp/Down/Left/Right, Home, End, Backspace, Delete, Space. Native select is single-choice, exact label, <=100 options; outcome verified, no automatic retries. Scroll commands use fixed document/element scrolling, not a generic native wheel recorder. Frame list supplies scoped frame IDs. Stop monitoring before changing frame. Data commands operate on the current tab's latest dataset; transforms are destructive in memory. Exports require a native save dialog. Terminal supports bounded buffer/cursor editing, completion and command-metadata masking; safe history remains allowlisted. Sensitive argument values are not written into history.

`tab recover` requests explicit two-step terminal confirmation to discard a crashed or cancellation-blocked target. It creates a fresh tab only after old contents are destroyed, discards data and references, and retains the old pending-operation lock until it drains. Previously dispatched effects cannot be reversed. If the target cannot be destroyed, close the application.

Recovery validation update: the GTK message box path stalled in CI runs 49534808901 and 49534816151 after 31/31 unit tests and native export assertions. Recovery now returns an explicit one-use confirmation command valid for 60 seconds, scoped to the current tab/document. Stop, navigation, or a tab switch revokes it. Invalid confirmation does not destroy the target. The old target is detached and must be destroyed before a new target is created. Latest desktop and packaging verification required.

Recovery privacy: confirmed destruction precedes clearing the discarded in-memory session via Electron's documented clearData, clearAuthCache and closeAllConnections APIs (https://www.electronjs.org/docs/latest/api/session). A persistent session is never purged by recovery. Private cleanup must complete before a fresh isolated private target is created; if cleanup fails, recovery is blocked and the application must be closed. The desktop regression seeds dummy cookies into isolated private and persistent sessions, then verifies the old private cookie is cleared and persistent data remains. Stop before disposal prevents it; stop after dispatch cannot undo the close, and the result reports cancelRequested. Tab switches and closure commands are rejected during disposal. A failed destruction or cleanup is quarantined. Final desktop validation pending.

## Phase 4

    workflow list
    workflow validate <id>
    workflow prepare <id>
    workflow run <id> <approval-token>
    workflow status
    workflow stop
    record start
    record pause
    record resume
    record stop
    record discard

Use the returned approval command only after reviewing the saved definition and preview. Workflow JSON editing/import/export is in Workflows. Script commands are intentionally unavailable. Phase 3 recovery is now verified; see docs/phase-3.md and Phase 4 notes.

## Phase 4.1
workflow prepare <id> ["<runtime parameter JSON>"] accepts explicit values; prefer the masked editor inputs and do not enter credentials. script list, script validate <id>, script status and script stop report local draft/runtime status. script prepare and script run reject execution until runtime isolation is established.

## Phase 5
network start|pause|stop|status|list|clear; network info <id>; network filter <key=value> (query, method, type, status, sort); network export. security overview|headers|cookies|forms|storage|transport|findings; security delete <id>; security scope; security test <token>; security report json|md|html. Active tests only on the controlled loopback fixture after explicit confirmation. No raw HTTP replay or arbitrary script.

## Phase 6
extension list; extension info <id>; extension install [bundled-id] (without ID opens native chooser); extension update (native chooser); extension confirm <token>; extension enable|disable|remove <id>; extension prepare <id>; extension run <id> <token>; extension stop; extension status; extension result <id>; extension preview <id> [offset] [limit]; extension filter <id> <column> <value>; extension sort <id> <column> asc|desc; extension export <id> csv|json. Registry command-name completion; local ID completion not yet implemented. network summary summarizes retained same-origin rows. No executable plugins.

## Phase 7.2
`dataset view [offset] [limit]` is an observation-only committed preview with producer, revision and export availability. `data list` includes datasetId, revision and producer. `data preview` remains bounded. Manual transforms create manual derivatives; reviewed extension transforms update the expected revision. `export csv|json` is for current manual/workflow data; use `extension export <id> csv|json` for reviewed extension data. `data clear` clears data in the active tab. Datasets workspace supports pagination and explicit clear/export controls.

## Contextual help and completion (Phase 7.5)
The prompt shows the active tab ID and private state. Tab completion uses registry commands and current element/frame/tab references, or explicitly requests workflow/extension IDs for the supported catalog commands. Results are ignored when input, terminal instance, tab, or document changes. Approval tokens and sensitive history are never completed. Command history remains allowlisted and in-memory, with private history disabled; switching tabs discards the old terminal session. Help workspace provides searchable registry-derived syntax/argument ranges/capabilities and Insert (not Run). `demo open` opens only the built-in loopback practice page. Ctrl+R reloads, Alt+Left/Right navigate, Ctrl+Plus/Minus/0 adjust the saved default zoom outside the terminal; Ctrl+C in terminal retains cancellation.

## Phase 8 console

Fresh profiles hide the console. Ctrl+backtick toggles it; native float/dock, close and enlarge controls are in its header. F6 or Escape leaves the terminal when the address field is available. Ctrl+Shift+C/V/A operate on selection and clipboard; Ctrl+C stops active work. History transfer is bounded (100 allowlisted entries) to the same active non-private document, and raw scrollback is discarded on remount. `dom tree [limit]` returns a tag-only bounded same-origin structure (default 300, maximum 500); `automation revoke` revokes the active interaction session. See [clipboard behavior](clipboard-behavior.md).

## Terminal identity

0xOwl Terminal v0.0.1 uses the exact visible prompt `0xO >`. The browser-only command syntax, tab/document scoping, safe history, and cancellation are unchanged. It is not an OS shell.
