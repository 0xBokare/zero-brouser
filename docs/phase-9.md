# Phase 9 — Official 0xOwl identity

Status: automated qualification passed at approved-logo revision 0424c6e19955eca0228eb6326bc4ea538759ca6d; physical acceptance pending. The proposed 0xBrowser identity is withdrawn. Product 0xOwl (Zero-X-Owl), developer 0xBokare, version 0.0.1, MIT, Linux x64. Preserve the original repository, existing Phase 9 branch and PR #9 rather than duplicate the stacked history. Base Phase 8 fa3a8c674cc3d5ca7c31ddd07b7d50b52220ecfc; withdrawn branch starting head 40a0d75b3c5e7198950504a8757c62da70c5d07d.

## Final Phase 9 qualification (2026-12-16)

Revision `0424c6e19955eca0228eb6326bc4ea538759ca6d`: [push](https://github.com/0xBokare/zero-brouser/actions/runs/49769131176), [PR](https://github.com/0xBokare/zero-brouser/actions/runs/49769143324), 147/147 tests, 10/10 native stages, zero full and production npm audit findings, source and packaged profile checks, sandboxed unpacked/extracted execution, SPDX SBOM and retrieved artifact checksum passed. [AppImage](https://github.com/0xBokare/zero-brouser/actions/runs/49769131176/artifacts/16985161919), [candidate](https://github.com/0xBokare/zero-brouser/actions/runs/49769131176/artifacts/16984742901), [screenshots](https://github.com/0xBokare/zero-brouser/actions/runs/49769131176/artifacts/16983499082). SHA-256 `11e18179f357e760f83d19f692236e07da3b4ade59723a0571136d4929b15629`; unsigned/unattested. Phase 10 inspected the downloaded images and found some premature captures; see browser-compatibility.md. No physical acceptance claim.

## Maintainer-approved owl artwork refresh

The earlier slashed-zero glyph has been superseded by the approved geometric owl silhouette, including ear tufts, cheek feathers, accent brow, white oval zero and round O eyes, and x-shaped beak. The shared vector source generates the README lockup, application SVG, all brand variants and PNG launcher icons. Existing historical evidence remains revision-bound; the refresh passed revision-bound CI.

## Implemented in the 0xOwl transition
- Original slashed-zero / round O / x-beak editable logo, light/dark/transparent/monochrome symbols, wordmark and banner, deterministic 16–512 px PNG rasterizer and package icon checks.
- Visible product names, native windows, menus, help, onboarding, settings, dialogs, report headings and exports; exact terminal prompt 0xO >, welcome version/tagline and separately visible tab/private context. Commands and browser-only execution unchanged.
- npm 0xowl, runtime name 0xOwl, AppImage 0xOwl-0.0.1-linux-x64.AppImage, current artifact and release manifest brand. Historical Zero-Brouser and 0xBrowser manifests remain verifiable; mismatched brand/file names rejected.
- Preserve legacy bootstrap productName aliases, internal executable, desktop ID, Chromium partition, file names, IPC and extension/workflow IDs. Source native harness seeds actual Phase 8 data, opens it with the pinned withdrawn identity, then 0xOwl, then tests offline rollback. Separate actual source and packaged default-path tests use isolated XDG directories. No automated profile migration, overwrite or deletion.
- Small browser-first visual refinements; native test additions for exact terminal prompt, non-editable selected webpage copy, context menu screenshot, dataset preview copy, previous repeated terminal and editor tests. Full visual inspection and additional native context menu operations remain pending.
- Naming audit includes both old identities; historical references retained. Preliminary search found overlapping Owl Browser product; npm and trademark availability not established. See branding.md.
- Preserve existing scoped approvals and reviewed declarative workflow execution. No arbitrary interactive grant or executable scripting; sensitive actions retain independent reviews.

## Verification and limitations
All previous CI results below apply only to their exact historical revisions, not 0xOwl. The withdrawn head failed its default source profile test after explicit-profile upgrade/rollback succeeded. The revised test searches the isolated window manager by exact expected title rather than assuming the npm Electron wrapper PID equals the child window PID, and reports missing-window diagnostics. Approved-logo CI has qualified the stack, generated assets and checksum. No public release, tag, version change, merge, repo rename or legal clearance. See known-issues.md and release-plan.md. Actual Kali i3/8 GB and Wayland/FUSE remain maintainer gates.

---

## Historical Phase 9 report — withdrawn 0xBrowser identity


Status: draft, partial acceptance. Base fa3a8c674cc3d5ca7c31ddd07b7d50b52220ecfc (Phase 8 push 49747129955 and PR 49747138323 succeeded). Version 0.0.1. No merge, release, tag or repository rename.

## Implemented
- Browser title, new tab, toolbar, About/Help, menu, floating tool titles, workspace headings, onboarding, approval and export text, terminal prompt, original SVG variants, deterministic raster generation, favicon, Linux launcher and AppImage name.
- Public npm name 0xbrowser, runtime display name 0xBrowser; retain bootstrap productName aliases, executable, desktop ID, profile paths, storage filenames, IPC, extension identifiers and workflow formats. No automatic profile copy or deletion. See rebranding-migration.md.
- Native repeated floating terminal clipboard, focused workflow/script editor paste/copy, denied background paste; additional genuine screenshot capture.
- Actual Phase 8 source profile upgrade and backup rollback harness. Tracked branding inventory script emits categorized JSON in CI diagnostics. Manual classification of residual references and generated artifact review remain required.
- Automation: retain existing reviewed declarative execution and bounded focus/hover/scroll sessions. Arbitrary clicking/typing/keys remain independently reviewed. No authorization expansion.

## Qualified intermediate revision
38aff8d1eb3631b870e85284da56c804e705f123: 144/144 unit tests, nine native stages, actual Phase 8 source profile upgrade and offline rollback, historical desktop suite, TLS, build, sandboxed unpacked/extracted launches, SBOM and retrieved artifact checksum verified. This revision precedes npm/runtime rename and later packaging refinements.

- [Push CI](https://github.com/0xBokare/zero-brouser/actions/runs/49758559139) / [PR CI](https://github.com/0xBokare/zero-brouser/actions/runs/49758572164)
- [AppImage](https://github.com/0xBokare/zero-brouser/actions/runs/49758559139/artifacts/16980092074) / [Complete candidate](https://github.com/0xBokare/zero-brouser/actions/runs/49758559139/artifacts/16980406057)
- [Phase 8 screenshots](https://github.com/0xBokare/zero-brouser/actions/runs/49747129955/artifacts/16974378045) / [Phase 9 screenshots](https://github.com/0xBokare/zero-brouser/actions/runs/49758559139/artifacts/16980107881)
- AppImage: 127547896 bytes; SHA-256 34ad675a380f4b53d5e5ca7b8c9d5043f400e51ca54954eecd1f8b38d3aa1f00. Unsigned; no release attestation. CI retrieval verified; no separate local download/visual inspection performed by the agent.

## Performance (CI only)
Phase 8 final push: AMD EPYC 7763, 4 logical CPUs, 15984 MiB. Phase 9 intermediate push: Xeon 6975P-C, 4 logical CPUs, 15702 MiB. Different runners/kernels; no causal improvement or physical-device claim.

| Mode (aggregate working set KiB) | Phase 8 | Phase 9 |
|---|---:|---:|
| Browser only | 704392 | 703084 |
| Docked workspace | 736812 | 731880 |
| Docked terminal | 765372 | 760256 |
| Floating workspace | 894116 | 891556 |
| Floating terminal | 906292 | 901960 |
| Both floating | 1038372 | 1034164 |
| Tools closed | 767388 | 760844 |

Two startup samples 538/500 ms vs 404/385 ms; shutdown 45/44 vs 32/35 ms. Median 500-element scan 239.010 vs 132.935 ms; 100-row extraction 5.975 vs 4.175 ms; workflow 5.73 vs 4.41 ms; repeated navigation 21.635 vs 15.23 ms. Cold/warm attribution and physical-device measurements remain unverified.

## Later CI findings
- 2ef230e: npm regenerated root lock metadata field ordering; fixed using generated delta in b9f384c. Downstream native setup skipped on failed gate.
- b9f384c: both native historical desktop runs reported a primary geometry-persistence timing race during secondary-instance file comparison. 3e14359 synchronizes on the actual visible primary terminal and saved bounds before the unchanged exact comparison. Fresh qualification required.
- Later head adds full identity handling, generated export labels, icon installation and audit. Never transfer earlier passing evidence to a later SHA.

## Remaining gates
Latest-head push/PR CI, packaged default profile compatibility and real maintainer data backup test, full screenshot/branding manual audit, native context menu/non-editable webpage selection/dataset clipboard, physical Kali X11/Wayland/FUSE/dragging/accessibility and equivalent workload performance, independent security review and authorized stacked integration. No unrestricted scripting or automation. See known-issues.md, release-plan.md and maintainer-acceptance.md.
