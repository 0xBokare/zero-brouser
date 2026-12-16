# Phase 8 — native browser experience

## Qualification decision — 2026-12-16

Automated implementation and packaging qualification passed. The internal, unsigned Linux x64 candidate is ready for the next round of physical maintainer testing. This is not a public release or independent security certification. [Draft PR #8](https://github.com/0xBokare/zero-brouser/pull/8) remains stacked on Phase 7 PR #7. No merge, tag or version bump.

- Implementation revision: `22aa2942f7137e26ff865efd30519f9e12530e38`.
- Base: `cbd08edc47a641d4db1bc97ac1e1d489817947ac`.
- Version: 0.0.1.
- [Push CI](https://github.com/0xBokare/zero-brouser/actions/runs/49746326512) passed; [PR CI](https://github.com/0xBokare/zero-brouser/actions/runs/49746334428) passed on synthetic merge `8d60cd9788b157aa2f8cebcb9bcbc68d652e5f89`.
- [Download Linux AppImage ZIP](https://github.com/0xBokare/zero-brouser/actions/runs/49746326512/artifacts/16973574675).
- [Download candidate including inventory, SBOM and SHA256SUMS](https://github.com/0xBokare/zero-brouser/actions/runs/49746326512/artifacts/16974462594).
- [Actual Phase 8 native screenshots and diagnostics](https://github.com/0xBokare/zero-brouser/actions/runs/49746326512/artifacts/16974621561); [Phase 7 baseline screenshots](https://github.com/0xBokare/zero-brouser/actions/runs/49727045563/artifacts/16966137311).
- Push artifact: Zero-Brouser-0.0.1-linux-x64.AppImage, 127531512 bytes, SHA-256 `f9385c1e8e17fc2e3b12a9cfbddc27eddd1a2ef30dca8101dd32b97ea6dee842`. The PR build is separately inventoried and has its own checksum.

## Implemented

Browser-first fresh defaults, compact tabs and navigation, local omnibox suggestions, native browser menu and completed-connection indicator. Independent hidden/docked/floating workspace and terminal, left/right workspace docking, resize handles, native floating window bounds/persistence and reset. Bounded tag-only DOM structure and preserved existing tool access. Safe terminal history is retained only for the same normal document; transient tool state is remounted. Native focused edit routes and X11 clipboard async handling. Reviewed 60-second/12-action sessions for focus, hover and scroll only; sensitive operations retain independent review. Existing privileged IPC, TLS, sandbox, workflow/extension and website permission boundaries retained.

Architecture details: [UI audit](phase-8-ui-audit.md), [workspace](workspace-management.md), [interface](browser-interface.md), [clipboard](clipboard-behavior.md), [permissions](automation-permissions.md), [threat model](threat-model.md).

## Regressions repaired

| Symptom | Root cause / resolution |
|---|---|
| Clipboard unavailable and false native content failures | Electron clipboard read returned a promise rather than a string in CI. Await read/write and verify caller, focus and document after async read; exact-content tests await the real native result. |
| Stale or moved elements during commands | Automation status appeared/disappeared in a height-changing shell row. Place status within fixed-height chrome; floating tools reserve no status/footer area. |
| Foreign opaque reference on a blank tab returned DENIED | Hidden-page check ran before stale-reference resolution. Reject unknown opaque references first without granting interaction to hidden pages. |
| Reviewed workflow starting from blank browser tab denied | Blank-surface suppression was implemented as zero viewport, conflating new-tab state with an explicitly hidden workspace. Main process now hides the blank native surface while retaining the designated browser workspace bounds; hidden expanded tools still have zero bounds. Existing workflow and stale-reference regression assertions preserved. |
| Loading stop command did not execute its handler | Interrupt registration bypassed handler. Explicit stop-loading observation now calls shared cancellation and stops Chromium loading. |
| Terminal prefill could survive a document switch | Clear pending prefill and new-tab query on context change. |

## Verified gates

Both runs passed: lock verification, npm ci, typecheck, lint, **142/142 unit tests**, full historical native desktop assertions, all seven Phase 8 native stages, profile single-instance/migration/quarantine/restart and persisted floating-layout checks, actual trusted native input, certificate rejection, bounded benchmark, production build, Linux packaging, launcher sandbox check, unpacked and extracted AppImage launch and graceful shutdown, SBOM schema, inventory/checksums and separately retrieved artifact verification. Full and production npm audits reported zero known findings at the run time. Audit results do not prove absence of vulnerabilities.

Native screenshots cover browser-only/new tab, four window sizes, suggestions/menu, docked left/right workspace, DOM, terminal docked/floating, both floating and approval dialog; the preserved desktop suite supplies additional settings, extensions and workspace screenshots. Diagnostic archives contain actual local-fixture screenshots, not design mockups. Phase 8 layout test checks actual native geometry, including programmatic native move/resize and minimize/restore. It is not a physical pointer-drag or Wayland certification.

## Performance

Measured in push X11 qualification on Ubuntu hosted runner; working-set totals are process sums, not unique physical RAM.

| Mode | Processes | KiB | Approx. MiB |
|---|---:|---:|---:|
| Browser only | 5 | 704976 | 688.5 |
| Docked workspace | 5 | 739960 | 722.6 |
| Docked terminal | 5 | 771800 | 753.7 |
| Floating workspace | 6 | 896112 | 875.1 |
| Floating terminal | 6 | 906536 | 885.3 |
| Both floating | 7 | 1039960 | 1015.6 |
| All closed | 5 | 765256 | 747.3 |

Both floating tools add two renderer processes; closing them returns the process count to five, not necessarily all warmed memory. The prior Phase 7 PR benchmark idle mean was 699080 KiB (682.7 MiB); Phase 8 push benchmark idle mean was 695466 KiB (679.2 MiB). Median scan500 244.255 ms vs 205.285 ms, extraction100 6.195 vs 5.67 ms, repeat navigation 21.995 vs 20.24 ms. These are identical synthetic workload shapes but different hosted CPU models (Phase 7 AMD EPYC vs Phase 8 Intel Xeon); this is a descriptive comparison, not evidence of an attributable speedup or a prediction for i3-4130/8 GB Kali.

## Remaining physical acceptance and limitations

- [Maintainer checklist](maintainer-acceptance.md) remains unsigned. Test actual Kali Linux x64, X11/Wayland, normal FUSE launch, scaling, manual move/drag and clipboard transitions, browser/terminal/tool editors and screen reader behavior. CI verified extracted AppImage launch, not physical-device FUSE.
- Separate native tool renderers are intentional. Raw terminal scrollback, transient inspector snapshots and approvals do not transfer between modes; only allowlisted same-document normal history can transfer. Settings/Library/Help remain main-window tools. Favicons are restricted to bounded PNG with generic fallback. Shortcuts are fixed defaults, not a user-customizable keymap.
- The dedicated suite verifies repeated page-input copy/cut/paste/select-all, omnibox, element and DOM copy, terminal copy and tool-window geometry. Exhaustive editor/dataset clipboard cases, real pointer dragging and cross-platform OS integration remain physical acceptance tasks, not separately certified by CI.
- Artifact is unsigned, provenance not attested; no release or integration authorization implied. Executable script runtime remains deferred.
