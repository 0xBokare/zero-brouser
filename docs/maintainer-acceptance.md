# Maintainer acceptance — not yet signed off

CI evidence: ordinary push and PR checks, native synthetic browser tests, HTTPS fixtures, scope/approval and profile regression, benchmark, packaging and extracted sandboxed launch are automated. See release-readiness.md for exact revision and run status. CI does not replace real device acceptance.

On an ordinary Linux x64 account, using a disposable profile and only non-sensitive sites:

- [ ] Download candidate, verify source/run/version, SHA256SUMS and unsigned status.
- [ ] Test normal FUSE launch and extracted launch with sandbox enabled; note distro, kernel and libraries.
- [ ] Create, switch, close tabs; navigate several ordinary websites; verify Back, Forward, Reload, zoom and address bar.
- [ ] Use keyboard and screen reader across all workspaces, 1024×768, 1280×720, 1366×768 and 1920×1080; inspect focus, labels, contrast, scaling, dialogs and scrollability.
- [ ] Run Help demo, terminal scan, element review, extract/filter/sort, CSV and JSON exports (cancel and overwrite).
- [ ] Save/prepare/run a declarative workflow and all six reviewed bundled extensions; verify script drafts never execute.
- [ ] Start/stop capture and passive security observations; inspect sanitized exports.
- [ ] Open/close private tab, confirm persistent data is unaffected; independently clear history/bookmarks/cache.
- [ ] Restart, verify settings/library/workflow/script/extension persistence and explicit migration review; use backups.
- [ ] Run benchmark and longer stability workload; record CPU/RAM/storage/OS, latencies, memory and any failures. No physical-device result is claimed until performed.
- [ ] Record crashes, rendering issues, accessibility barriers and security concerns. Sanitized synthetic evidence only.
- [ ] Review remaining advisories, SBOM coverage, provenance/signing and independent security review.
- [ ] Explicitly accept integration and any public release separately.

## Stacked integration order

As inspected on 2026-12-16, each PR is open, draft and reported mergeable. No merge performed.

| PR | Head | Base | Last PR CI at inspection |
|---|---|---|---|
| [#4](https://github.com/0xBokare/zero-brouser/pull/4) | 03759a409a6aac01245b051df653ee2f269c96f8 | main | [49554810395](https://github.com/0xBokare/zero-brouser/actions/runs/49554810395) passed |
| [#5](https://github.com/0xBokare/zero-brouser/pull/5) | 250e6201238b5885076e329f553913d46103308a | phase-4/script-engine-workflows | [49594893612](https://github.com/0xBokare/zero-brouser/actions/runs/49594893612) passed |
| [#6](https://github.com/0xBokare/zero-brouser/pull/6) | 67fd0703b16f75d247bb8848c72b2b3859a66633 | phase-5/network-security-workspace | [49597615737](https://github.com/0xBokare/zero-brouser/actions/runs/49597615737) passed |
| [#7](https://github.com/0xBokare/zero-brouser/pull/7) | See latest PR head | phase-6/extension-sdk | See release-readiness.md |

Maintainer reviews #4 then merges with history-preserving strategy if accepted, retargets #5 to main and reruns fresh CI; repeat #6 then #7. If merge commits or conflict resolution change content, inspect the actual diff and rerun mandatory gates on each resulting revision. Do not squash/rebase without reconciling the stacked dependencies, do not force-push protected branches, and do not merge based on stale CI. No authorization to merge or release is implied.

## Phase 8 physical acceptance (not signed off)

- [ ] Start fresh and restart on Kali Linux x64, i3-4130/8 GB/SSD; check browser-only defaults and no hidden console process.
- [ ] Test X11 and Wayland separately; record session type, kernel, Electron version and display scaling.
- [ ] Open, reorder and switch tabs; verify local suggestions, menu, TLS rejection, favicons and shortcuts.
- [ ] Dock left/right, resize with mouse/keyboard, float each tool and both tools, move/minimize/restore/dock/close, maximize/fullscreen, restart persisted modes and reset layout.
- [ ] Repeatedly copy/cut/paste/select-all between page inputs, selected text, omnibox, inspector, terminal, workflow/script inputs and dataset preview; verify actual values using only synthetic markers.
- [ ] Review a bounded focus/hover/scroll session, verify remaining actions/expiry, revoke, change document/frame/tab, cancel and confirm independent sensitive actions still prompt.
- [ ] Compare idle/browser-only/docked/floating/closed-tool memory and CPU with Phase 7 on the same machine; record only sanitized observations.
- [ ] Verify package inventory/checksum, sandboxed launch and shutdown; approve PR #8 separately after its mandatory CI is green.

PR #8 is stacked on PR #7; neither is authorized to merge or release.

### Phase 8 candidate for physical retest

Use the verified implementation `22aa2942f7137e26ff865efd30519f9e12530e38` [candidate ZIP](https://github.com/0xBokare/zero-brouser/actions/runs/49746326512/artifacts/16974462594). Both CI runs passed all automated gates and retrieved artifact verification. The full Phase 8 report records the artifact checksum and native diagnostics. Physical acceptance remains unsigned; do not mark any device-specific checkbox passed from hosted CI alone.

## Phase 9 physical acceptance (all pending)

- [ ] Back up actual Phase 8 profile offline, test with a disposable copy; verify cookies, settings, bookmarks, history, layouts, workflows, drafts and extensions; verify rollback and second-instance rejection.
- [ ] Verify 0xOwl desktop launcher, icon sizes, native FUSE and sandboxed extracted startup as non-root.
- [ ] Verify X11 and Wayland clipboard, repeated native shortcuts, selected webpage text, context menus, floating tools, workflow/script editors and dataset preview.
- [ ] Verify actual drag/resize, both floating tools, compact dimensions, keyboard focus, scaling, accessibility and browser-only space.
- [ ] Verify approval cancellation, origin/document changes, sensitive prompts and private browsing isolation.
- [ ] Record equivalent performance workloads and stability on i3-4130/8 GB SSD; record revision and checksum.
- [ ] Explicitly review integration, repository rename and eventual public release separately.

## Phase 10 acceptance (not signed off)
Follow [physical testing](physical-testing.md), [browser compatibility](browser-compatibility.md) and [integration plan](integration-plan.md). Record candidate checksum, exact SHA, actual hardware, X11/Wayland, real FUSE, accessibility, scaling, monitors, clipboard, profile backup/restore and sustained performance. Independent security and name review, provenance and explicit integration/release authorization are separate gates.

## Phase 10.1
Use updated physical-testing.md report template. Native download/upload, permission, session, media/PDF, browser shortcuts, viewport, sandboxed FUSE, device performance and profile upgrade/rollback are separate physical gates. CI is not hardware sign-off. Phase 10.2 integration/independent review and legal decisions remain authorized-only.

## Phase 10.2

Use physical-acceptance-phase-10.2.md to record actual revision-bound Kali, FUSE, device, printer, display/accessibility, profile and performance results. No hardware result prefilled. Independent review, name/legal, supply chain, integration and explicit publication authorization remain separate gates.

## Phase 10.3 physical package (not signed off)

See physical-acceptance-phase-10.3.md for commands, disposable profile, rollback and bug report. Use only an explicitly qualified exact revision from phase-10.3.md; do not use superseded Electron 45.7.0 candidate for public browsing. No physical results, review, deferral or release approvals recorded.

## Scope approval — 2026-12-17

Maintainer decision recorded 2026-12-17 (0xBokare): camera, microphone and geolocation are explicitly deferred for the first alpha of 0xOwl 0.0.1. Production access remains denied in normal and private sessions; no provider, credentials, synthetic devices or coordinates are enabled. This is a scope decision, not positive-device qualification or a waiver of denial regressions. Reopening requires separate approval and safe lifecycle qualification. No authorization to merge, rename, sign, attest, tag or publish.

Physical tests must confirm denial instead of attempting positive capture/location qualification; no physical test or release sign-off has been supplied.
