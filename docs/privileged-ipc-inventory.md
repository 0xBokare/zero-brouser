# Privileged IPC inventory — Phase 10.3
Source reviewed at fb1854e064c3e2f960baeacc2b8b72233c86e293: handlers.cjs, contracts.cjs, script-library.cjs, workflow-library.cjs, preload.cjs, layout.cjs, main.cjs. All routes require exact registered local WebContents and its main frame, never guest/subframe. M=main, W=workspace, T=terminal. Named tests cover relevant surface, not every failure branch.

| Channel | Sender | Input | Capability/scope | Side effect / failure | Regression |
|---|---|---|---|---|---|
| zero:downloads | M | nullable action, expected | focus for changes, exact doc | list/cancel/open/save; reject | browser-native |
| zero:chrome-action | M | action enum, expected | focus/doc | mute/fullscreen/reopen/print; reject/false | browser-native, printing |
| zero:site-info | M | expected | doc, recheck after cookie count | sanitized info; reject | browser-native |
| zero:site-clear | M | expected | focus, confirm, doc/origin, no jobs | scoped storage clear; reject/false | browser-native |
| zero:session-clear | M | none | focus | reset session; reject | browser-session |
| zero:site-reset | M | expected | focus/doc | revoke notification; reject | browser-native |
| zero:layout | M/W/T | strict action union | role restrictions, closing | layout persistence/windows; reject | phase8 |
| zero:browser-menu | M | bounded point | focus, print callback doc | native menu; reject | browser-native |
| zero:find-page | M | text/direction, expected | focus/doc, no jobs | find; timeout/reject | browser-native |
| zero:clear-find | M | expected | doc | clear selection; reject | browser-native |
| zero:exit | M | none | trusted main | close | desktop/shutdown |
| zero:edit | M/W/T | edit enum | focused contents | native edit; reject | phase8 |
| zero:terminal-history | M/T | null/safe line, expected | doc, private no history | bounded transient history; reject | terminal tests |
| zero:terminal-prefill | M/W | printable command, expected | doc, role | send text, not execution; reject | new IPC unit |
| zero:command | M/W/T | bounded line, expected for tools | visible tools, executor authorization | structured command result/reject | desktop/workflows/extensions |
| zero:get-state | M/W/T | none | role | snapshot; reject | desktop |
| zero:get-commands | M/W/T | none | role | help; reject | desktop |
| zero:paste | M/W/T | none | focus, doc recheck | read max 4096; reject | phase8 |
| zero:get-settings | M/W/T | none | role | read; reject | desktop |
| zero:save-settings | M | strict settings | zoom blocked during jobs | persist/zoom; reject | settings/desktop |
| zero:get-library | M | none | main | read history/bookmarks; reject | desktop |
| zero:library-action | M | enum, optional expected | private/retiring denied; cache no jobs | clear/bookmark; reject | desktop/browser-native |
| zero:copy | M/W/T | bounded string | focus | clipboard write; reject | phase8 |
| zero:bounds | M | bounded rect | active, main | clamp; invalid ignored | IPC/phase8 |
| zero:script-library | M/W | strict action union, UUID | W visible+expected, private denied, import/export recheck | draft store/import/export; reject | scripts/desktop |
| zero:workflow-library | M/W | strict action union, UUID | W visible+expected, private denied, import/export recheck | workflow store/import/export; reject | workflows/desktop |

Outbound zero:state, zero:downloads-changed, zero:chrome-shortcut, zero:terminal-prefill are separate from inbound privilege. No raw ipcRenderer exposed. Main command/library/settings retain some optional expected contexts; inspect stale/focus behaviors in full review.

## Phase 10.5 follow-up
26 routes retained; no added privileged endpoint. Session request/check delegates notifications only. [Native scope run 49974708860](https://github.com/0xBokare/zero-brouser/actions/runs/49974708860) at ec11e003 passed all ten controlled normal/private contexts; bridge/require/process absent; stale document IPC rejected. [Internal review](security-review-phase-10.5.md). Independent review still required.

## Phase 11 added and changed routes — internal review

The old table remains revision-bound. Phase 11 adds five inbound terminal-specific routes (31 total, including the pre-existing 26). G denotes the registered native auxiliary-group owner, identified by its group UUID and exact main frame. Main-only operations remain main-only. Detached and embedded owners use native window/view visibility and sender checks; page guests have no bridge. Read `handlers.cjs`, `layout.cjs`, `groups.cjs`, `overlay.cjs`, `terminal-transfer.cjs`, `terminal-journal.cjs`, `terminal-snapshot.cjs` and `preload.cjs`.

| Channel | Sender | Scope and validation | Effect / retention |
|---|---|---|---|
| zero:terminal-transfer | M/T current owner | Focus, exact active normal document, bounded validated payload, no recovery, permitted target mode | One-use memory-only transfer; 15 s visible, 5 min hidden |
| zero:terminal-take-transfer | M/T destination owner | Exact normal active document and destination mode | Consume one staged snapshot or null |
| zero:terminal-snapshot-reply | M/T current owner | Exact request ID, owner, main frame and active normal document; 1.5 s request deadline | Resolve single pending snapshot |
| zero:terminal-command | M/T current visible owner | Exact document and existing command executor/gateway | Execute existing command; bounded journal relay |
| zero:terminal-results | M/T current owner | Exact document, safe integer sequence; no private retention | Read up to eight results, bounded per result and time |

Changed routes: `zero:layout` accepts bounded group actions, validates external group ownership and visibility, geometry requires focused matching owner; `zero:terminal-prefill` accepts visible workspace/group contexts only and sends text, not execution; `zero:command` accepts visible tool/group contexts with exact document and existing capability rules; `zero:script-library` / `zero:workflow-library` admit visible groups only for the matching active tool; `zero:edit` requires native window and contents focus, not only contents focus. Group placement rejects main-only Library/Settings/Help in external modes, including persisted layouts. Outbound `zero:terminal-results-ready` and `zero:terminal-snapshot-request` carry notifications/one-time request metadata; no raw IPC renderer interface. Independent review still required.

[Extended run 50023884679](https://github.com/0xBokare/zero-brouser/actions/runs/50023884679) at `e141baa` passed the ten controlled production denial contexts (normal and private main, same-origin frame, cross-origin frame, background and fresh document). Both native layout suites passed the new main-only external-mode denial regression. Independent review remains outstanding.

## Phase 12 local IPC
Two new typed inbound channels, zero:local-terminal and zero:project, plus corresponding change notifications. No generic shell-command execution method, raw filesystem API, environment getter or browser protocol server. The former requires exact visible primary terminal owner and local main frame, focus on input and mutation, globally selected session for input; selected visible group sessions for read/resize. The latter requires exact trusted main file frame, visible Project tool for file operations, focus for mutations and native confirmation for trust/run/delete. Root ID binds file operations. Settings can read trust state and make an explicit trust decision. Review local/ipc.cjs, local/project.cjs, local/terminal.cjs, pty-helper.py and preload; external security review remains open.

Phase 12.1 additions within the same two strict typed channels: `split`, `move-group`, `split-direction`, `maximize-group`, `group-size`, `stop` require trusted focused terminal ownership; `search`, `search-cancel`, `watch` require trusted main Project renderer and root ID, bounded queries/paths; `profiles` returns only availability and profile IDs; `run` accepts validated project-relative cwd and rechecks identity after confirmation. Root replacement revokes trust and requests terminal closure. No new general-purpose endpoint. Review exact source and independently test stale and external owners before release.

Phase 12.2 within the existing strict local channels: preferred-profile stores a validated installed profile, view stores the explicit mode, both only from the focused trusted terminal owner; no process launch. Run accepts an optional absolute interpreter path after trust and confirmation, verifies lexical/resolved identity and cwd/revision; no general command-string bridge. Dismiss requires a focused current owner, an exited session with unconfirmed cleanup and native confirmation, and removes only the record, not OS processes. Output and input remain bounded and terminal-group scoped. Remote renderers cannot enumerate profiles, preferences, environment or process state through these routes.

## Phase 13

Trusted focused main renderer automationServer IPC manages local service, pairing, approval, revocation and activity; no guest exposure. External protocol only fixed registry, never generic IPC. See [permissions](automation-permissions.md).

## Phase 13.1

No additional privileged channel. The existing focused trusted main-renderer automationServer IPC displays quota/connection/drain counters only. Runtime result and event validation does not expose generic IPC, shell, CDP or project filesystem capabilities.
