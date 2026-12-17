# Phase 10.2 — final acceptance (draft)

Version 0.0.1; preserve 0xOwl / 0xO >. Baseline de290296eee5befaaebc5a288ef469f46144309d. Phase 10.1 automated scope passed; see phase-10.2-audit.md. New branch contains initial audit, default-denial regression and native-file inventory implementation. No device grant, physical printer, signing, merge, rename, tag, release, or version change. Exact-head CI and artifact qualification pending at source-writing time.

Gate A partial: new tests and inventory need successful native/CI/package and retrieved verification; camera/mic/geo positive qualification, printing and accessibility not complete.
Gate B blocked: actual Kali hardware and devices/printer.
Gate C blocked: full internal assessment and independent security/accessibility review.
Gate D partial/blocked: native component/license mapping incomplete, legal clearance, provenance/signing authorization.
Gate E blocked: explicit authorization, approved PRs, fresh integration CI and rename risk.
Gate F blocked: no public alpha decision until mandatory gates pass and maintainer explicitly authorizes release.

See media-permissions.md, geolocation.md, printing.md, security-review-phase-10.2.md, independent-security-review.md, accessibility.md, legal-and-naming-review.md, native-component-inventory.md, release-provenance.md and physical-acceptance-phase-10.2.md. Freeze unrelated features. No executable scripting, AI or cross-platform expansion.

## Implementation follow-up

An explicit Ctrl+P/browser-menu print action now routes through a document-scoped native confirmation and non-silent native print. Policy tests and native confirmation cancellation added; actual print output and native job lifecycle remain unverified. AppImage file scan and device-denial tests remain subject to exact-revision CI.

## 2026-12-16 acceptance continuation

Last fully verified candidate f6e49d2adc4161c275dce638c8c4fd2f68256639: push 49812966450 passed 167 tests and native stages including print confirmation cancellation, retrieved SHA256 0b5e90667a049aacb7766a04c03677c66728b98824d3662646464257f65e7124, candidate 17006324655, AppImage 17008520104. Stability 49812966702 passed. Extended 49815386567 passed isolated media, location, generated PDF and sampled accessibility tests. Permission-policy removal does not stop live tracks or location watches; trusted per-device API absent in pinned Electron. Production device/location grants stay denied. Native printer test 49813824075 failed without default printer; new CUPS fixture, reviewed PDF save and virtual output tests are pending. Further security, notice packaging and native SPDX/retrieval checks are implemented but not fully qualified at writing. Gate A partial; B/C blocked; D partial/blocked; E/F blocked. No merge, rename, signing, tag, version change or release authorized. See PR #12 for exact-head status and evidence.

## Verified acceptance checkpoint — 2026-12-16

All four workflows on exact source 0438cc4989ca1f1ff724e16aec6dd4a3e7f2d1a8 succeeded: [push CI](https://github.com/0xBokare/zero-brouser/actions/runs/49849272747), [PR CI](https://github.com/0xBokare/zero-brouser/actions/runs/49849295153), [targeted printer/inventory](https://github.com/0xBokare/zero-brouser/actions/runs/49849272633), [stability](https://github.com/0xBokare/zero-brouser/actions/runs/49849272628). 170/170 unit tests; 20/20 essential native stages; 300/300 bounded synthetic cycles with zero failures; both npm audits reported zero vulnerabilities. Native printer output generated 9056-byte one-page PDF and 120 rows matching the asymmetric raster marker (threshold 35), independently replicated in targeted workflow. CUPS text extraction is garbled; raster success is not text/accessibility or physical print qualification. Real device grants remain denied. Native re-extraction verified 86 regular files, six ELF files, five notice files and SPDX file hashes/schema.

Verified internal candidate (push, not PR merge build): [AppImage artifact](https://github.com/0xBokare/zero-brouser/actions/runs/49849272747/artifacts/17023279295), [candidate bundle with checksums](https://github.com/0xBokare/zero-brouser/actions/runs/49849272747/artifacts/17022704967), 127597048 bytes, SHA256 dcae943d9bd2ba9aa8b71993b3807810a3ff6c4cf0a534b2f42a890c96671cc7. Unsigned/not-attested. PR merge build is a different artifact (7dde261b0f41f23a2955928ce1b0d1b1bc55db246b9a67a4619b8b349bef31ff). Never mix these hashes. Maintainer physical test can use the push candidate with the exact revision and checksum; newer branch commits require new verification.

Follow-up source eef1f785cbb1e84444c374b31271d34e2b2bdd73 adds exact Node upstream notice plus packaging enforcement. New candidate qualification pending. This does not change browser feature behavior. Gate A partial (production device and full accessibility still unavailable); B blocked (physical tests); C blocked (independent review); D partial/blocked (full native notice/source obligations and legal/signing); E/F blocked (explicit approval). No public release or merge. See physical-acceptance-phase-10.2.md for maintainer procedure and independent-security-review.md for independent reviewer scope.

## Superseding verified checkpoint

Exact f7479c4156a342942c40d0d7e0081198722a98b8 passed push 49851711617 and PR 49851719228: 170 tests, 12 historical native, 20 essential, 87 files/six ELF/six notices, SPDX/retrieval, CUPS raster and sandbox. Candidate 17026741699, SHA256 4684cf46e4cdbe8dfa1e6e7ff443e5d955b590d3ec551f86afcae42b462eba2c. Earlier pending status is superseded; new Phase 10.3 runtime security upgrade requires separate qualification. See phase-10.3.md.
