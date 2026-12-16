# Phase 8.1 — UI and architecture audit

Baseline cbd08edc47a641d4db1bc97ac1e1d489817947ac, Phase 7 PR #7, both completed CI runs [push 49727035889](https://github.com/0xBokare/zero-brouser/actions/runs/49727035889) and [PR 49727045563](https://github.com/0xBokare/zero-brouser/actions/runs/49727045563) passed. Before-redesign genuine native screenshots at 1024×768, 1280×720, 1366×768, 1920×1080 and workspace views are in [baseline diagnostics](https://github.com/0xBokare/zero-brouser/actions/runs/49727045563/artifacts/16966137311). These are the unchanged Phase 7 application, not mockups.

## Observations and reproduction status

Maintainer reports intermittent clipboard on physical Kali, repetitive approval, dashboard appearance, excessive permanent workspace/console footprint. Source review confirms structural issues: App.tsx always mounts xterm, activity sidebar and status strips; inspectorVisible defaults true; tools replace the browser viewport and zero bounds revoke approvals. BrowserBar has duplicate status and controls, no local suggestions or native stop-loading, emoji-like glyphs. These are directly reproducible from baseline default layout and screenshots. Physical clipboard intermittence is not yet reproduced on Kali here; source establishes likely contributors, not proof of root cause.

| Area | Existing design / finding | Planned correction |
|---|---|---|
| Native composition | BrowserWindow trusted shell, separate WebContentsView per tab; DOM overlays cannot cover native page | Docked layout measured centrally; real separate sandboxed child BrowserWindows for floating tools; no unsafe z-index trick |
| Layout | ResizeObserver measures only viewport; static initial bounds; sidebar/terminal always mounted | Fresh hidden defaults, validated persisted modes, clamp geometry, destroy closed windows, independent dock dimensions |
| Clipboard | Terminal uses IPC read capped at 4096, writes sanitized selection; native editing relies on focused view; no native context menu/edit menu; window shortcuts only local renderer | Native focus-aware edit actions/context menus, explicit bounded IPC, xterm keyboard handling, real clipboard content regression; no web clipboard grants |
| Approval | authorization.cjs warns once per interactive verb outside registered test fixture; highlight/read/scan/extract are already nonmodal; workflow/extension gateways already review once and check nested capabilities | Preserve independent sensitive prompts; short-lived explicit bounded session for narrowly classified low-risk interactions only, origin/document/frame/tab identity, revoke on lifecycle/stop |
| Shell | tabs fixed strip, permanent activity sidebar/status/footer; input address only; toolbar lacks stop-loading | Compact tabs, local suggestions, menu, actual navigation state and minimal new tab |
| Focus | shell keydown cannot see remote WebContents input; xterm captures Tab/Ctrl+C | Native before-input-event routing for browser chrome shortcuts, native editing and terminal escape; avoid website-wide interception |

Security constraints: exact sender and frame checks, child roles restricted to fixed trusted local files and scoped existing command bridge, no remote preload, no permission bypass. Native approval dialogs parented to trusted shell/tool window. Existing Phase 7 full-workspace mode remains available as an explicit expanded tool view, not default. Reuse prior tests; update selectors/layout setup only where semantics intentionally change. Physical X11/Wayland and i3/8GB acceptance remain external.

## Linux X11 reproduction
Initial Phase 8 native regression at 5e6625f reproduced Ctrl+V failure in a focused WebContentsView (paired CI 49740845120/49740908164). Explicit native edit routing at eab7854 made actual clipboard paste pass, but subsequent selection/copy still failed. The regression retains actual byte equality, selection-range and focused-window checks, and records only boolean/length/shortcut diagnostics, never clipboard text. Physical Kali cause remains unconfirmed.

## Closure evidence

The 22aa294 implementation passed [push CI](https://github.com/0xBokare/zero-brouser/actions/runs/49746326512) and [PR CI](https://github.com/0xBokare/zero-brouser/actions/runs/49746334428). The observed clipboard return-type boundary was corrected by awaiting clipboard operations; native exact-value tests passed. The status strip reflow, stale-reference guard ordering, and blank-surface/workspace distinction were corrected without weakening historical desktop assertions. Before and after screenshots are linked from phase-8.md. The original physical Kali symptom is still subject to maintainer retesting.
