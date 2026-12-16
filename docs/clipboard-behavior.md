# Clipboard behavior

Use ordinary Ctrl+C/X/V/A for editable browser/omnibox fields and page selection. Native context menus target the originating WebContents. Ctrl+Shift+C/V/A in 0xOwl Terminal copies selected sanitized text, pastes bounded text, and selects output. Ctrl+C remains cancellation while an operation is active; an idle selection can be copied. Inspector Copy copies a reference; DOM structure Copy copies bounded tag-only rows. Workflow/script editors are ordinary trusted inputs.

The trusted clipboard IPC requires exact sender/frame and focused WebContents. Terminal paste is capped at 4096 characters; copy is validated and sanitized. No clipboard contents are written to diagnostics. Website clipboard permissions remain denied; OS-native user editing is distinct from granting JavaScript clipboard APIs. Linux CLIPBOARD and PRIMARY selections are not interchangeable; use explicit copy/paste for CLIPBOARD.

Native X11 tests reproduce the earlier missing paste; explicit focused native dispatch and deferred selection handling produced successful paste and selection. Copy remained failing despite a selected, focused input and observed keyDown in CI 49742345447/49742353112. The later attempt restores Chromium default handling for page copy/cut rather than adding broad permissions. Qualification retains exact byte comparisons and reports failures. Physical Kali and Wayland causes remain unconfirmed. Do not claim a complete clipboard fix before all native checks pass.


Follow-up at 722e4a0: push run 49743437576 passed all three repeated page paste/select/copy/cut cycles, omnibox byte comparisons, inspector and DOM copy, and terminal copy. Awaiting clipboard operations and validating the read result fixed the observed CI non-string boundary; no website permission was granted. Other desktop/layout checks on that revision failed, so it is not a release candidate.

## Verified candidate

Revision `22aa2942f7137e26ff865efd30519f9e12530e38` passed all dedicated native clipboard stages in both [push CI](https://github.com/0xBokare/zero-brouser/actions/runs/49746326512) and [PR CI](https://github.com/0xBokare/zero-brouser/actions/runs/49746334428), and passed the historical desktop suite and packaging gates. The native test's three page-input cycles verify actual clipboard text and input values, as do omnibox, inspector/DOM and terminal tests. This does not certify every editor or Wayland combination; see the physical acceptance checklist.

## Phase 9 qualification pending

Test terminal paste and selection across focus changes, floating terminal, workflow/script inputs, dataset preview, selected webpage text, native context menu, docking transitions and repeated multiwindow copy/paste. Compare actual clipboard bytes and input values using synthetic markers only. Record X11, Wayland and physical results independently.

## Phase 10

Native X11 harness adds actual context-menu select all, copy, cut and paste using synthetic markers and original page destination values. Context-menu action validity is rechecked against active tab, current document and no in-flight automation. Existing keyboard, terminal, dataset, workflow, script and inspector tests retained. Never log clipboard contents; no background clipboard grant. Physical Wayland unverified. Inspect current revision CI and diagnostics rather than assuming a test passed.
