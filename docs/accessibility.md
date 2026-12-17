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
