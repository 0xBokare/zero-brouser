# Phase 14.2 — overhead visual identity and final compatibility

Baseline: browser a3f82dca85bd89834ecab7b767cd45ceb4b538db (all seven workflows passed), SDK 8df83c730d0c77e3f4ecbdcdf0a4f6ce32639853 (all four workflows passed). Those results qualify the earlier side-view Bowl, not this new artwork. [Browser baseline CI](https://github.com/0xBokare/zero-brouser/actions/runs/50108394325) · [SDK baseline CI](https://github.com/0xBokare/0xOwl-SDK/actions/runs/50109851665).

The new [visual identity](branding.md) uses two circular path layers, an outer rim and shaded recessed basin with transparent center. No eyes or side-view geometry. No feature, protocol, profile or terminal changes. All nine icon sizes, renderer SVG, wordmarks, banner, transparent and monochrome variants derive from the same source.

The exact-revision browser and SDK results, generated artifacts and their checksums are recorded in [browser PR #19](https://github.com/0xBokare/zero-brouser/pull/19) and [SDK PR #2](https://github.com/0xBokare/0xOwl-SDK/pull/2). Only completed exact-revision workflows count as evidence. Protocol v1 expected digest edd26a5d6e588577fc94b155cc1d271633fc2cd6d9fbbf7c867987e4ae5c0eb7; SDK pin must follow the final browser revision. No new release, signing, repository rename or merge.

Physical 8GB Kali, FUSE/Wayland, actual personal profile, independent security/accessibility and naming/legal/provenance remain separate. Existing same-name browser risk and unverified registry ownership remain. Do not conflate screenshot generation with independent visual review.

## Recovery from d58adbb

Runs [50115296764](https://github.com/0xBokare/zero-brouser/actions/runs/50115296764) and [50115316114](https://github.com/0xBokare/zero-brouser/actions/runs/50115316114) compared mint #76C7A5 with expected #246B55. The probe called preload directly. Saving the preference returns data to the caller, while App.save updates React and its layout effect sets the document theme. The bypass left both images dark even after persistence. The probe now submits the Settings form through two light/dark cycles and checks storage, rendered theme, image decoding and exact SVG content. No product or security workaround is needed.

Run npm ci, npm run typecheck, npm run lint, npm test, npm run renderer:build and node scripts/docs-check.cjs --baseline. The local runner denied Unix socket binds in 11 tests. Hosted CI is authoritative for transport, isolated profile upgrade and rollback, package launch and retrieval. Check the exact head in the linked PRs for results and SHA-256 values. The visual artifact contains native windows, local README rendering and generated icon sheets. Packaging diagnostics include actual unpacked and extracted windows. Each capture index distinguishes source from the checked-out merge revision.

## Legacy review

The 59 original review findings included obsolete instructions, notice headings and a false match inside bowl-art. Updated active copy. Preserve prior candidate filenames in installation and compatibility records, historical naming decisions and screenshots, fixture paths, previous release manifest validators, checks for retired prompts and explicit migration records. Bootstrap, profile, transport, temporary-file, extension and IPC keys remain stable. The 20 px launcher joins the historical eight sizes. Site favicons still come from the page. See the SDK report on PR #2 for cross-repository parity.

## Bundled asset verification

[Recovery run](https://github.com/0xBokare/zero-brouser/actions/runs/50212446252) reached the light palette and exposed a second mismatch. The dark symbol is also the HTML favicon. Vite emitted it as a file but inlined the light symbol and changed double quotes to single quotes. Both now use external local files. CI compares both built files with the originals before the separate decoded renderer assertions. The README proof stops before external badge URLs. The inactive scripts/owl-art.cjs is historical source only.

The first passing theme run at 8f67e1b rendered all native windows but its X11 asset sheet caught an empty frame. Discard that sheet. The replacement captures the composited page, requires all 19 comparison images and both large icons to decode, and checks bounds and pixel contrast in each image rectangle. Native windows still use full desktop capture. The consent dialog is included in the same checksum index.

## Packaged profile readiness

The PR diagnostics from 37d5982 showed all three default-profile windows closing with zero tabs. A title is available before renderer startup. The push job also stalled during profile verification. Each isolated launch now matches its PID, waits for accessible tab controls, requires a nonzero tab count at shutdown and retains the path equality checks. Failure cleanup is bounded. No application startup, profile location or permission behavior changed.
