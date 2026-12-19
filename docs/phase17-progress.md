# Automation Studio progress

## 17A · 19 December 2026

The starting points are browser b8ad544 and SDK 01af6c3. Both Phase 16 PRs remain drafts. All 18 baseline runs passed. The recovered hour-run artifact recorded 110 rounds, 220 Inspector cycles and 1,320 closed connections. Main, shell and page idle RSS were 221.08, 252.32 and 141.07 MiB. Physical Kali verification and independent reviews remain open. Do not reuse these numbers as Phase 17 qualification.

The audit covered the Phase 15 and 16 records, program.cjs, workflows.cjs, recorder conversion, WorkflowPanel, Explore, insert, permission and execution gateways, IPC, protocol adapter, SDK clients, layout and theme. Reuse workflow v2 and the existing library. Keep v1 JSON and explicit recording conversion. The Inspector can bind a single current enabled control. Read extracts a permitted property on that target. Full table extraction is a page operation. Projecting a repeated group via a temporary node ID into a portable plan would make the target unreliable and is intentionally excluded.

## Decision

The editor represents a structured tree as connected blocks. Nesting defines execution order. Dragging a connection moves the subtree into a specific list position. A child cannot contain an ancestor. No independent edge table, arbitrary jumps or detached executable vertices exist. A path and preorder index identify each source node within one revision. Only workflow JSON crosses the library IPC boundary. The existing browser compiler, plan commitment and per-action checks remain authoritative.

React Flow offers general handles, viewport and selection support, but requires mapping unrestricted edges back to ordered blocks, a second selection model and another dependency to audit and ship offline. The existing step list has straightforward keyboard access but no branch layout. A small custom React view uses native buttons, CSS connections and browser drag events with keyboard alternatives. It adds no third-party package or license. We own interaction maintenance. This decision is based on the 30-node execution ceiling and integration cost. No comparative library timing or compressed size is claimed.

The browser accepts at most 64 KiB, 30 steps, four levels, 20 iterations per loop, 100 expanded steps, 100 operations, 100 aggregate iterations and 90 seconds. Layout, undo, selection and annotations are editor concerns. Runtime values stay out of saved definitions. Live progress comes from the executor. Authorization is never a graph attribute.

Resume on phase-17/visual-automation-studio and phase-17/automation-studio-sdk. Verify git status, the latest draft PR checks and protocol pin before accepting any candidate. Outstanding work at this checkpoint includes editor implementation, insertion regression, Studio verification, SDK alignment and packaging.

## 17B–H

- Implemented connected structured editing, controls, search, drag, multi-selection, ordered moves, variables, conditions, templates and JSON fallback. Dataset input is bounded and runtime-only. Inspector insertion supports replacing a target. Browser progress reports step paths.
- Local PASS for typecheck, the 170-command documentation check and 21 tests in studio and workflows. Registered native Studio tests in the desktop suite.
- Pending native results, installed SDK, performance, documentation and packaging. Test immutable saved definitions separately from editable drafts. Review command and input scope whenever adding a node.

## 17I–L · Candidate handoff

Audit 6494db1, structured editor 75be74e, browser integration 215078a and first qualification fa3b515. The next change adds repeat scope checks, explicit JSON focus, detached and light captures, multi-step Inspector insertion and timed render fixtures. 22 targeted tests passed. See [acceptance](phase17-acceptance.md) for remaining checks. Use the SDK pin after browser CI and verify both archives before physical testing. Keep any failed checks attached to their original revisions.

## Follow-up after native runs

8e0abf7 and e282875 passed the desktop and native editing stages including a second unsaved insertion, conversion-free JSON focus, detached workspace and light theme. Subsequent work adds recorder conversion with explicit initial navigation omission, reversible draft switching, bounded highlighted JSON, failed node identity and skipped branch reporting. Local suite now passes 23 tests. Rerun all checks after updating the SDK pin. Earlier run results do not qualify the new revision.
