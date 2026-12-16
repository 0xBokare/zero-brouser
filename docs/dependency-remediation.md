# Dependency remediation — Phase 7.4

Internal engineering review, not an independent audit. Baseline lock 2917d99, [PR audit log](https://github.com/0xBokare/zero-brouser/actions/runs/49719098129/job/153158014339), actual npm audit JSON in artifact 16962458300. 13 affected package entries: 12 moderate, one high; production-only audit zero. These counts are packages, not unique advisories. All reported installed nodes below are development/packaging dependencies; a vulnerable build chain can still compromise artifacts and is release relevant.

| Package | Installed | Severity | Affected range | Advisory or upstream cause | Affected parents | Decision |
|---|---|---|---|---|---|---|
| `@electron/asar` | 3.4.1 | moderate | `3.2.1 - 4.3.1` | glob | @electron/universal, app-builder-lib, electron-winstaller | Review remaining transitive chain; no forced downgrade |
| `@electron/universal` | 2.0.3 | moderate | `1.3.2 - 3.0.3` | @electron/asar, minimatch | app-builder-lib | Review remaining transitive chain; no forced downgrade |
| `app-builder-lib` | 26.18.0 | moderate | `>=24.13.4-alpha.0` | @electron/asar, @electron/universal, dmg-builder, electron-builder-squirrel-windows, minimatch, semver | dmg-builder, electron-builder, electron-builder-squirrel-windows | Review remaining transitive chain; no forced downgrade |
| `dmg-builder` | 26.18.0 | moderate | `24.13.4-alpha.0 - 27.0.0-alpha.15` | app-builder-lib | electron-builder | Review remaining transitive chain; no forced downgrade |
| `electron-builder` | 26.18.0 | moderate | `19.25.0 || 24.13.4-alpha.0 - 27.0.0-alpha.15` | app-builder-lib, dmg-builder | direct affected path | Review remaining transitive chain; no forced downgrade |
| `electron-builder-squirrel-windows` | 26.18.0 | moderate | `24.13.4-alpha.0 - 27.0.0-alpha.15` | app-builder-lib, electron-winstaller | direct affected path | Review remaining transitive chain; no forced downgrade |
| `electron-winstaller` | 5.4.0 | moderate | `>=3.0.0` | @electron/asar, temp | electron-builder-squirrel-windows | Review remaining transitive chain; no forced downgrade |
| `glob` | 7.2.3 | moderate | `<=14.0.5` | GHSA-c6wh-w8c3-cv3g | @electron/asar, rimraf | 14.0.8+/15.0.1+ require legacy API migration; retain as blocker |
| `minimatch` | 9.0.9, 10.2.6 | moderate | `7.0.0 - 11.0.7` | GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4 | @electron/universal, app-builder-lib | 11.0.8 candidate |
| `rimraf` | 2.6.3 | moderate | `2.3.0 - 3.0.2 || 4.2.0 - 6.1.3` | glob | temp | Review remaining transitive chain; no forced downgrade |
| `semver` | 7.7.4 | moderate | `7.0.0 - 7.8.5` | GHSA-rfgr-cjwv-66j6 | app-builder-lib | 7.8.6 candidate |
| `tar` | 7.5.24 | high | `<=8.0.1` | GHSA-25mm-r35j-6hgm, GHSA-mhqm-9wj8-w7r4, GHSA-jmj2-9c5q-vw73, GHSA-hqgx-p3r3-2cfg, GHSA-gvrf-jx37-rjv5, GHSA-6wwr-g865-f46r, GHSA-4pf9-5fpx-xmr6, GHSA-3wwj-8j6r-q339, GHSA-98v3-7xjr-fg83, GHSA-wpwg-r92p-fjjh, GHSA-rgjp-p5j7-w36x, GHSA-qv2w-fc3h-pm27, GHSA-p96f-8xj2-g85p, GHSA-mpg7-vg3p-wc3m, GHSA-ffhw-4r4q-5cwv, GHSA-7c32-79xj-j3jp, GHSA-72fp-85cc-g945, GHSA-xm6h-2993-3ch9, GHSA-9hmx-4f52-v64x, GHSA-9239-v992-p74f, GHSA-5qxq-cgm8-6j7r, GHSA-343g-5v7x-x325 | direct affected path | 8.1.9 candidate |
| `temp` | 0.9.4 | moderate | `>=0.8.4` | rimraf | electron-winstaller | Review remaining transitive chain; no forced downgrade |

Direct advisory references from the actual baseline audit:

- glob: [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) — moderate; range `<=14.0.5`.
- minimatch: [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) — moderate; range `>=7.0.0 <11.0.1`.
- minimatch: [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) — moderate; range `>=7.4.0 <=11.0.7`.
- semver: [GHSA-rfgr-cjwv-66j6](https://github.com/advisories/GHSA-rfgr-cjwv-66j6) — moderate; range `>=7.0.0 <7.8.6`.
- tar: [GHSA-25mm-r35j-6hgm](https://github.com/advisories/GHSA-25mm-r35j-6hgm) — high; range `>=7.5.22 <8.0.0`.
- tar: [GHSA-mhqm-9wj8-w7r4](https://github.com/advisories/GHSA-mhqm-9wj8-w7r4) — high; range `<8.0.0`.
- tar: [GHSA-jmj2-9c5q-vw73](https://github.com/advisories/GHSA-jmj2-9c5q-vw73) — high; range `>=7.5.5 <8.0.0`.
- tar: [GHSA-hqgx-p3r3-2cfg](https://github.com/advisories/GHSA-hqgx-p3r3-2cfg) — high; range `<8.0.0`.
- tar: [GHSA-gvrf-jx37-rjv5](https://github.com/advisories/GHSA-gvrf-jx37-rjv5) — high; range `<8.0.0`.
- tar: [GHSA-6wwr-g865-f46r](https://github.com/advisories/GHSA-6wwr-g865-f46r) — high; range `>=7.5.22 <8.0.0`.
- tar: [GHSA-4pf9-5fpx-xmr6](https://github.com/advisories/GHSA-4pf9-5fpx-xmr6) — high; range `>=7.5.5 <8.0.0`.
- tar: [GHSA-3wwj-8j6r-q339](https://github.com/advisories/GHSA-3wwj-8j6r-q339) — high; range `>=7.5.5 <8.0.0`.
- tar: [GHSA-98v3-7xjr-fg83](https://github.com/advisories/GHSA-98v3-7xjr-fg83) — high; range `>=7.5.22 <8.0.0`.
- tar: [GHSA-wpwg-r92p-fjjh](https://github.com/advisories/GHSA-wpwg-r92p-fjjh) — high; range `<8.0.0`.
- tar: [GHSA-rgjp-p5j7-w36x](https://github.com/advisories/GHSA-rgjp-p5j7-w36x) — high; range `>=7.5.0 <8.0.0`.
- tar: [GHSA-qv2w-fc3h-pm27](https://github.com/advisories/GHSA-qv2w-fc3h-pm27) — high; range `<8.0.0`.
- tar: [GHSA-p96f-8xj2-g85p](https://github.com/advisories/GHSA-p96f-8xj2-g85p) — moderate; range `>=7.0.0 <8.0.0`.
- tar: [GHSA-mpg7-vg3p-wc3m](https://github.com/advisories/GHSA-mpg7-vg3p-wc3m) — high; range `<8.0.0`.
- tar: [GHSA-ffhw-4r4q-5cwv](https://github.com/advisories/GHSA-ffhw-4r4q-5cwv) — high; range `<8.0.0`.
- tar: [GHSA-7c32-79xj-j3jp](https://github.com/advisories/GHSA-7c32-79xj-j3jp) — high; range `<8.0.2`.
- tar: [GHSA-72fp-85cc-g945](https://github.com/advisories/GHSA-72fp-85cc-g945) — high; range `>=7.5.22 <8.0.0`.
- tar: [GHSA-xm6h-2993-3ch9](https://github.com/advisories/GHSA-xm6h-2993-3ch9) — high; range `<8.0.0`.
- tar: [GHSA-9hmx-4f52-v64x](https://github.com/advisories/GHSA-9hmx-4f52-v64x) — high; range `<8.0.0`.
- tar: [GHSA-9239-v992-p74f](https://github.com/advisories/GHSA-9239-v992-p74f) — high; range `<8.0.0`.
- tar: [GHSA-5qxq-cgm8-6j7r](https://github.com/advisories/GHSA-5qxq-cgm8-6j7r) — high; range `<8.0.0`.
- tar: [GHSA-343g-5v7x-x325](https://github.com/advisories/GHSA-343g-5v7x-x325) — high; range `<8.0.0`.

## Remediation candidate
Generated with npm 22-environment resolver, in a temporary directory, no install scripts, not `npm audit fix --force`. [Candidate run](https://github.com/0xBokare/zero-brouser/actions/runs/49719633047) emitted an actual lock delta. Applied scoped overrides in ef0926a for app-builder-lib semver 7.8.6, minimatch 11.0.8 and tar 8.1.9, @electron/universal minimatch 11.0.8, node-gyp tar 8.1.9. Candidate audit: 10 moderate, 1 low, no high or critical. A major transitive version override requires full Linux build, packaged launch, and native regression validation; the candidate result is not final acceptance. Legacy glob consumers use older callback/API contracts, so no blind major override. Windows/macOS packaging not verified.

Electron pinned 45.7.0, listed by [upstream releases](https://releases.electronjs.org/?channel=stable) (Chromium 156.0.8078.129). Electron's [support policy](https://www.electronjs.org/docs/latest/tutorial/electron-timelines) maintains latest three stable major lines. Reviewed 2026-12-16; recheck before publication. Supported major is not proof of complete security.

Remaining build-chain findings, unsupported platform validation and independent security review block public alpha. Only trusted pinned dependencies and controlled build inputs should be used. Do not publish an artifact merely because an audit count decreased.

### Installed-lock follow-up
The actual installed audit of ef0926a ([PR 49719853860](https://github.com/0xBokare/zero-brouser/actions/runs/49719853860)) reports 12 affected packages: 8 moderate, 4 low, no high/critical; this differs from the temporary candidate audit. New direct low-severity minimatch advisory GHSA-3924-r96c-gp9w affects 11.0.6–11.0.9. Remaining chains involve glob and its parents, minimatch and its parents, and legacy platform packagers. npm suggests electron-builder 26.18.1 (non-major) in this newer report; generate and evaluate a fresh lock candidate rather than trusting an earlier audit. Full packaging remains gated by HTTPS fixture verification.

## Verified installed dependency update
Revision 8bc62c9a07b139e2bfcf3e1dc39d229e9f0050d5 passed [push 49720982206](https://github.com/0xBokare/zero-brouser/actions/runs/49720982206) and [PR 49720990840](https://github.com/0xBokare/zero-brouser/actions/runs/49720990840): 119/119, native desktop, isolated TLS, benchmark, Linux build and sandboxed AppImage. Generated lock candidate upgraded electron-builder 26.18.0 → 26.18.1 and minimatch 11.0.8 → 11.0.10 while retaining tar 8.1.9 and semver 7.8.6. Actual installed full audit: **10 moderate, 0 high, 0 critical**; production-only audit zero. No major builder downgrade or forced audit fix. Remaining package entries:

| Package | Installed | Severity | Advisory or upstream cause | Affected parents |
|---|---|---|---|---|
| `@electron/asar` | 3.4.1 | moderate | glob | @electron/universal, app-builder-lib, electron-winstaller |
| `@electron/universal` | 2.0.3 | moderate | @electron/asar | app-builder-lib |
| `app-builder-lib` | 26.18.1 | moderate | @electron/asar, @electron/universal, dmg-builder, electron-builder-squirrel-windows | dmg-builder, electron-builder, electron-builder-squirrel-windows |
| `dmg-builder` | 26.18.1 | moderate | app-builder-lib | app-builder-lib, electron-builder |
| `electron-builder` | 26.18.1 | moderate | app-builder-lib, dmg-builder | direct affected path |
| `electron-builder-squirrel-windows` | 26.18.1 | moderate | app-builder-lib, electron-winstaller | app-builder-lib |
| `electron-winstaller` | 5.4.0 | moderate | @electron/asar, temp | electron-builder-squirrel-windows |
| `glob` | 7.2.3 | moderate | [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) | @electron/asar, rimraf |
| `rimraf` | 2.6.3 | moderate | glob | temp |
| `temp` | 0.9.4 | moderate | rimraf | electron-winstaller |

Legacy glob-related packaging dependencies remain a supply-chain release blocker until compatible remediation or explicitly reviewed mitigation is accepted. Linux CI passed; Windows/macOS distribution not validated.

## Linux-specific packaging migration
Investigation 49724546601 compared real lockfiles: latest registry-tag Electron Builder 26.18.0 candidate 13 findings, Electron Packager 20.3.1 candidate zero. No forced downgrade or glob override. Qualification run [49725123760](https://github.com/0xBokare/zero-brouser/actions/runs/49725123760) generated a 136-package lock, installed it, observed zero npm audit findings, passed 132/132 unit tests, native desktop and expired-certificate test, unpacked and extracted sandboxed launch. It failed the final SPDX schema check (documentComment field, corrected to comment); candidate artifact SHA-256 11e35c9db8fb7f3c6c88c5a7ea1eff4d483e7aba1c0b6f4789425a94a5975d22 is diagnostic only. Adopted the actual generated lock, removed legacy Builder and overrides, retained Electron 45.7.0. New Linux packaging stages explicit runtime source, built renderer and zod; verifies Electron zip and AppImage type-2 versioned asset SHA-256 against upstream release metadata before use. Inputs in scripts/linux-build-inputs.json. No separate external packager script execution. Full normal paired CI including schema validation is required before closure. Native FUSE, other distros, signature verification and independent review remain unverified.

## Final installed verification — December 16, 2026

Packager 20.3.1 replaced the legacy Builder chain in 7eed9ab using the generated candidate lock; no forced audit fix or incompatible override. 136 lock entries, Electron unchanged. Final application 662012f passed ordinary paired CI 49726485197/49726492789, including installed dependency tree, zero full and production npm audit findings, native tests, packaged launch and graceful shutdown, SPDX schema validation and retrieved artifact checks. Earlier candidate-only evidence and failed schema attempt are superseded for acceptance by this paired result. The npm advisory blocker is resolved at this time; native runtime review and future advisory monitoring remain necessary.
