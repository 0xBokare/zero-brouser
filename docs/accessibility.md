# Accessibility assessment — engineering targets

WCAG 2.2 AA principles are engineering targets, not a formal desktop conformance claim. Historical Phase 7 native layout and sampled focus/accessible-name checks passed at 662012f according to release-readiness.md; new Phase 10.2 checks not executed.

| Area | Method | Status |
|---|---|---|
| Keyboard navigation | Tab/Shift+Tab through omnibox, tab strip, menu, downloads, settings, site info, docked/floating terminal/workspace, dialogs; verify Escape and focus restoration | Pending |
| Semantic states | Inspect accessibility tree, icon button names, current tab, expanded states, error/live status, permission decisions and progress | Pending |
| Contrast | Measure actual foreground/background pairs in supported themes; normal text 4.5:1, large 3:1, meaningful UI boundaries 3:1, visible focus; never rely on green alone | Pending |
| Layout | 1024x768, 1280x720, 1366x768, 1920x1080; scaling, zoom, reduced motion, clipping and floating focus | Pending |
| Screen reader | Real Orca with speech output, focus order and announcements; record Linux session and version | Not tested |
| External review | Qualified separate reviewer, scoped assessment, findings and remediation | Blocked |

Use synthetic fixtures and sanitized screenshots. For each finding record ID, exact revision, window size/scale, expected vs observed, severity, remediation and retest. Do not count automated DOM assertions as actual screen reader output. See [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

## 2026-12-16 measured continuation

Extended CI 49815386567 passed sampled X11 layouts at requested 1024x768,1280x720,1366x768,1920x1080 (last actual 1919x1079), 11 named controls each, visible solid 2px focus, omnibox, site-information/download keyboard access and Escape focus restoration. Chromium AX samples named region, address combobox and downloads button. Dark text/muted/focus contrast 14.64/5.62/12.90:1; light 14.65/6.39/5.41:1. Improved panel focus, explicit blocked device states, notification expiry and named download progress. Sampled evidence only: full keyboard paths, reduced motion, scaling, Orca and independent assessment remain open.

## Phase 10.3

Existing four-size sampled focus/AX/contrast evidence remains revision-specific. Re-run extended workflow on Electron 45.8.0. No Orca speech verification, OS scaling or independent review yet; keyboard traps, reduced motion, selected tab announcements, terminal/docked/floating, menus and error announcements need full matrix. Formal certification not claimed.

## Phase 10.5 qualification boundary
Previous extended sampled AX, keyboard focus and contrast remain revision-bound, not WCAG conformance certification. Real Orca speech, exhaustive tasks, physical display scaling and desktop integration require independent testing. Detached-view permission timeout is not accessibility evidence. See [physical checklist](maintainer/physical-testing.md) and [final acceptance](release/final-acceptance.md).

## Phase 11 draft
See [design system](ui-design-system.md) for calculated dark-palette contrast. Named controls, on-demand search, keyboard-adjustable splitters and edge selectors provide keyboard alternatives. Full rendered contrast, screen reader, scaling and physical Wayland acceptance remain open. WCAG AA is a target, not certification.

## Phase 11 native evidence

At `bc71c73`, the [full native CI](https://github.com/0xBokare/zero-brouser/actions/runs/50015921773) passed compact navigation focus, terminal search and keyboard placement/resize checks, native overlay focus and the full workspace suite. Evidence is sampled synthetic X11. Physical Wayland, scaling, real Orca speech, complete keyboard task paths and independent assessment are still required; see P11–P16 in [physical testing](maintainer/physical-testing.md).

### Phase 11 continuation

Group tabs now expose tab/panel relationships and Home/End/arrow navigation, with one selected tab in the tab order. Splitters support axis-specific arrow keys, Home/End limits, Escape/pointer cancellation and visible focus. The extended native probe exercises the actual Chromium AX tree and overlay keyboard geometry, not an emulated claim of Orca speech. See [extended run](https://github.com/0xBokare/zero-brouser/actions/runs/50023884679) for results. Physical screen reader and independent acceptance remain open.

### Measured extended native results — e141baa

[Extended CI 50023884679](https://github.com/0xBokare/zero-brouser/actions/runs/50023884679) passed. 11 named browser controls at each requested 1024×768, 1280×720, 1366×768 and 1920×1080 window (last actual 1919×1079). Group tabs and named tabpanel observed in the actual Chromium AX tree; one selected tab in the tab order; Home/End/arrow navigation moved focus; separator bounds and overlay keyboard geometry passed. Visible focus was 2px; reduced-motion emulation returned 0.00001s transition/animation durations.

| Sampled token contrast against surface | Dark | Light |
|---|---:|---:|
| Primary text | 14.21:1 | 14.65:1 |
| Muted text | 6.86:1 | 6.39:1 |
| Focus | 8.27:1 | 6.95:1 |

No claim of full rendered WCAG conformance, physical scaling or actual Orca speech.
