# Phase 15 · Reviewed programs

Open the [synthetic form](https://github.com/0xBokare/0xOwl-SDK/tree/phase-15/workflow-sdk/physical) on loopback port 8765 in a normal tab. Open Workflows and import [the sample](../examples/workflows/reviewed-records.json). Review the definition and origin. Prepare run, confirm the plan, review each site action and verify two rows. Reload and pair again before testing another client. The site can change between inspection and dispatch.

## Find and wait

Use the Bowl Console. System Terminal, Node and Python have separate interpreters.

```text
locator preview '{"role":"textbox","label":"Search fixture"}'
locator count '{"role":"button","visible":true}'
locator find '{"name":"fixture","partial":true,"ignoreCase":true,"pick":"first"}'
wait condition '{"all":[{"is":"ready","value":"complete"},{"is":"visible","target":{"role":"textbox"}}]}' 4000
```

Selectors match discovered controls in the permitted frame, including accessible open roots. Combine ref, role, name, label, text, placeholder, title, alt, id, testId, css, within, visible, enabled and attribute. Use attribute with key and value from the allowlist in [locators](../src/core/locators.cjs). CSS supports tags, IDs, classes and simple combinators. Parent selectors stay within a root. Matching is exact by default. Use pick with first, last or a zero-based index. Count and preview return all matches unless narrowed. Find rejects ambiguity. A new scan invalidates old IDs. Incomplete scans fail closed. Recheck the page after a missing, detached or changed target. Closed roots and cross-origin frames remain inaccessible.

Compose all, any and not up to two layers with five children per group. Leaf tests include exists, missing, visible, hidden, enabled, disabled, count, text, noText, url and ready. Use a locator with attribute for attribute checks. Text is observed page text. A stopped load event cannot establish application readiness. Polling rechecks the document and observes cancellation. Slow browser calls may require drain time.

## Format and execution

The local library assigns a UUID. Version 1 recordings remain editable. Use Steps to convert supported recordings to version 2 and replace field values with masked inputs. Split unsupported recordings manually at navigation boundaries. Edit JSON, reorder or remove steps, validate, save, duplicate or confirm deletion. Imported JSON never starts automatically. Files are unencrypted. Use synthetic literals only. Never place credentials in definitions, labels or diagnostics.

- Use version 2, name, exact origin, optional description and inputs (up to eight string names), steps and limits. Error handling stops on failure. A plan can contain 30 source steps, four block levels, 100 expanded steps, 100 total iterations, 20 per loop, 100 operations, 90 seconds and 64 KiB. Counts include both branches. Browser limits can only be lowered.
- Use set with as and value. A value is a literal JSON value, a from reference with optional single field, or a join array of strings and references. At most 40 variables and 16 KiB total. Fill and select require a reference. No computed paths or executable expressions.
- Use if with when, then and otherwise. Nest another if for alternative cases. Comparisons take left, op and right. Use eq, ne, lt, le, gt, ge, contains, starts, ends, empty or nonempty. Supply a null literal on the right for emptiness. Equality uses strict identity. Prefer scalar fields. Use repeat, while, forEach or forMatches with count and steps. Match iteration exposes a snapshot of role, visible and enabled only. Use break or continue inside loops.
- Actions include scan, locate (count into as), read (property into as), click, focus, fill, clear, check, uncheck, select, scroll and extract. Read covers visible name, role, text, state and selected attributes. Extract stages text, links, images or a table in the browser dataset. Wait takes when and timeoutMs. Assert stops on failure. Log records the action without values. Return validates up to 4 KiB and reports the type only. Stop ends normally. Open is allowed only as the final top-level same-origin destination without query or fragment. Review a fresh plan for the next document.
- Preparation binds the definition, inputs, tab and document for 60 seconds. One running workflow holds the executor. Breakpoint true pauses before that step. Pause at checkpoints, step or resume in Operations. Time continues during a pause. Stop all cancels workflows and disconnects clients. Inspect prior effects before fresh review. No interrupted action is retried. The last tab status includes at most 50 v2 events. Filter, clear the view or export masked diagnostics from the main window after execution.

See the [command inventory](reference/terminal-commands.md), [protocol](../protocol/specification.md) and [progress](phase15-progress.md). External programs use a stricter subset. The browser owns review and execution.

## Evidence

PASS for focused local regression, type checks and command documentation. Hosted Linux results are linked in the draft PR. MANUAL VERIFICATION REQUIRED for Phase 15 on hardware and independent reviews. Release approval is outside this phase.
