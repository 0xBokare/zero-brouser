# Phase 16 progress

- [x] 16A inspected browser 8c8f098 and SDK 5c8e633, reconciled prior CI. Physical walkthrough and additional screenshots pending.
- [x] 16B–G shared DOM service, picker, safe details, search, frames and commands
- [x] 16H negotiated SDK methods and installed checks
- [x] 16I workspace and local fixture
- [x] 16J automated baseline at a3b9567 and 2e6e595. Physical acceptance remains open.

Reuse elements.world and guarded send in a fixed isolated context. Keep control references and read-only node references distinct. Check the document and owner on every lookup. Preserve the gateway for all writes, with no new shell or evaluation channel. Use the existing workflow compiler, pairing service, protocol generator and installed fixture harness.

Resume from git log and the latest hosted checks on the two phase-16 branches. Preserve Phase 15 evidence and record missing tests explicitly.
- [x] 16B Guarded paginated traversal and bounded weak references. Native checks pending.
- [x] 16C Native overlay picker, bounded lifetime, cancellation and object cleanup. Manual visual checks pending.
- [x] 16D Allowlisted attributes, inert markup preview, computed properties, box metrics and accessibility hints. Use Elements for computed control names.
- [x] 16E–F Bounded tag, ID, class, //tag and text search, locator suggestions, 30-second mutation counters and collection discovery. Same-origin frame selection reuses discovery. Structured exports use existing extraction.
- [x] 16G DOM console commands and JSON locator suggestions. Validate suggested targets with locator preview before workflow use.
- [x] 16I Explore tab with paginated drill-down, picker, preview, detail views and observation controls. TypeScript passed locally.
- Historical 16J local run · Local workflow suite 14/14, protocol 4/17 with 13 socket EPERM errors. Run Linux hosted matrix on the latest revision. Verify screenshots, package hashes and SDK pin before accepting. Inspect the draft PR for current results.
- Local checkpoints d701b3c typed inputs, ddfcac2 traversal, 471ea07 picker, bdb7a80 details, 0fb9948 search, c307c38 console, bc1284b protocol. Hosted commits may combine checkpoints.

Browser 27e47fa passed protocol, visual, docs and native terminal checks. Desktop CI 50363323973 reached the locator view but the test omitted the disclosure glyph from the visible row label. Corrected the selector and added 100 through 50,000 node samples, scoped picker cancellation, snippet copy and box visualization. Recheck both events.

Desktop at 86923fa passed expandable rows and size checks. Added field queries, exact control conversion, live summaries, focused picker shortcut, native selection and open/closed root assertions. Qualification on the final revision remains required. Phase 15 saved programs passed in installed SDK run 50363660643 with two records, eight steps and eleven operations per language.

Browser 94532af passed desktop tests with native mouse selection, no click effect, debugger listener cleanup, exact control identity, filtered search, stale shadow nodes and large subtree sampling. Capture the locator result and masked variable row directly because they fell below the fold in the first screenshots. Test that fresh SDK sessions cannot reuse DOM references and that metadata alone grants no DOM reads.

At the historical 94532af checkpoint, gaps included a separate privileged picker tooltip, complete accessibility computation for arbitrary nodes, automated workflow editor insertion, full live subtree diffs and general repeated-group extraction. Do not treat the current hints as a full accessibility audit. The CLI and SDK intentionally expose no arbitrary DOM mutation path.

## Endurance correction

SDK run 50365511445 encountered BUSY after round 37. Closing a read-only Explore panel submitted both a watch stop and an overlay clear without having acquired either. Release only acquired resources after outstanding panel calls settle. Preserve the one-job lock and rerun the same measured reads. Prior desktop, installed programs and package tests passed at 9d58da8. Re-pin and requalify the correction.

## Phase 16.1 starting audit · 19 December 2026

The browser at a3b9567 and SDK at 2e6e595 passed 9 and 8 hosted checks. [Extended qualification](https://github.com/0xBokare/0xOwl-SDK/actions/runs/50370115986) superseded the earlier BUSY failure with 109 completed hour-run rounds, 2,180 queries and 218 panel cycles. This evidence applies only to the starting pair. Standalone stability was excluded by changed-path filters, not consolidated.

| Gate | Starting classification | Remaining verification or implementation |
|---|---|---|
| A | Implemented and verified | Both heads, workflow history, permission gateway, isolated discovery, SDK contract and editor reviewed |
| B | Partial | Native picking and highlighting work. Missing trusted hover tooltip and keyboard cleanup tests |
| C | Partial | Heuristic metadata needs computed AX values and source distinctions |
| D | Missing | Replace manual paste with validated insertion preserving the draft |
| E | Partial | Counts need incremental visible subtree reconciliation |
| F | Partial | Basic fields work. Add bounded relationships, combinations and positions |
| G | Partial | Collection discovery needs paged selected fields, repeat inference and export |
| H | Partial | Paged drill-down needs expandable branches, keyboard and layout evidence |
| I | Partial | Keep read-only handles distinct. Test parity and optional structured data |
| J | Partial | Saved record walkthroughs passed. Extend installed demonstrations |
| K | Implemented and verified | Keep the lock and ownership cleanup. Repeat on the new pair |
| L | Implemented but unverified on new revisions | Measure identical content, bytes, long runs and recovery |
| M | Intentionally restricted | Never extend to private, credential, closed-root or foreign content |
| N | Manual verification required | Inspect native captures on the new revisions |
| O–R | Missing for new revisions | Regenerate pin, contracts, packages, kit, reports and check final CI |
| Future phase | Deferred | Full visual workflow graph and unrestricted selectors remain outside this work |
- B–C Added isolated picker tooltip and source-filtered computed AX properties. Tooltip unit check passed. Native checks pending.
- D Added a document-scoped editor buffer, undo, direct insertion and final control identity checks. TypeScript and 166-command reference validation passed.
- E–F Added bounded dirty-node batches, lazy expandable branches, pause, resume, scoped queries and parsed CSS, field and XPath subsets. Two unit checks and TypeScript passed.
- G–H Added selected-page projections, safe column validation, consent-based export, accessible branch navigation, computed detail fields, native evidence checks and timing probes. Three focused tests, typecheck and 169 command registrations passed locally.
- K–R Verify Linux qualification on the final commits. The 9 and 8-run starting baselines are historical. Inspect PR #23 and SDK PR #6 for actual final evidence. Physical DPI, keyboard, Wayland, scaling and release reviews remain manual.

## 16.1 implementation and verification record

- [x] Tooltip, AX metadata, expanded tree refresh, restricted selectors, reviewed step insertion and data projections implemented. See phase16-acceptance.md for limits.
- [x] 19 December 2026 · CI on 68a6110 caught early tooltip sampling. Native 50c34ab passed tooltip, nonactivation, Escape and computed Submit assertions before stopping at initial watch. The watch counters had a misplaced loop body. Four focused tests now pass locally including overflow, single-use invalidation and repeated stop.
- [x] Both missing-grant checks passed on 50c34ab in the hosted protocol suite. Standalone stability paths restored.
- [ ] Verify final browser CI, native screenshots, SDK pin, identical fixture measurements and fresh both-duration endurance artifacts. Use draft PR 23 for exact revision results.
- [ ] Physical Kali startup, display scaling, alternate window managers and independent reviews. Historical physical evidence covers only 14.4 startup.

Hold Phase 17 until the remaining engineering and qualification work has been reviewed.
