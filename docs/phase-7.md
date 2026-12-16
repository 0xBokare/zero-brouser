# Phase 7 — Alpha hardening

Status: started; not release-ready. Baseline: 67fd0703b16f75d247bb8848c72b2b3859a66633. PRs #4, #5, #6 remain stacked and unmerged. Target PR base: phase-6/extension-sdk. No merge or publication authorization.

## Compatibility policy (proposed)
Keep manifest v1 exact appVersion 0.0.1 and its canonical digest unchanged until migration is implemented. Introduce a separately versioned manifest format with a bounded, explicitly reviewed compatibility range grammar and prerelease semantics. Reject malformed ranges. Never reinterpret legacy permissions or silently accept changed packages. Persist approved package identity and digest; a digest is not a publisher signature. Quarantine incompatible or changed bundled rows individually, disabled, without deleting their original definitions. Require fresh review of changed definitions and permissions. Revoke all affected execution approvals. Preserve original storage on migration failure; use validated temporary files and atomic replacement, with a recoverable backup. Downgrades must fail closed without rewriting unknown formats.

## Initial source findings
- manifest.cjs couples compatibility to a literal application version.
- store.cjs rejects the whole library for a changed bundled digest; storage is an unversioned array.
- manager.cjs uses dataset content digest as a cleanup proxy; identical content does not prove ownership. Track dataset generation, producer, extension version/digest, tab, document and origin. Revoke export on any replacement or failed execution.
- manager.cjs invalidates all extension result references on any library change; scope invalidation and separately revoke pending approvals.

## Release gates (not yet satisfied)
- [x] Migration, downgrade, corruption and approval regression tests (Phase 7.1)
- [x] Dataset ownership and cancellation (Phase 7.2)
- [x] UI context identity tests (Phase 7.3)
- [x] Privacy/lifecycle and native HTTPS fixture tests (isolated loopback)
- [x] Dependency advisory review and supported Electron verification (final installed audit zero)
- [x] Onboarding, terminal help and genuine screenshots
- [ ] Comprehensive accessibility audit
- [x] Synthetic Linux performance measurements
- [ ] Physical low-end and cross-platform performance validation
- [x] npm ci, typecheck, lint, unit, native desktop, build and sandboxed Linux packaging
- [x] Artifact startup/shutdown, checksums, recognized SBOM schema and version consistency
- [ ] Complete native-component inventory and authorized provenance/signing
- [x] User and draft release documentation
- [ ] Maintainer integration and publication decisions

Executable scripts/extensions remain unsupported. Proposed release 0.1.0-alpha.1; do not bump until compatibility is validated. No independent audit, physical hardware benchmark, or public alpha readiness is claimed.

## Phase 7.1 implementation evidence
Implemented v2 bounded compatibility, versioned library migration, quarantine, historical digest/downgrade tests, fail-closed manager revocation and Electron profile locking. On ada98f092ef01abb450df5cf3f8fbd3acc7f9295 push CI 49710510227 passed 85 tests, native profile checks, build, packaging and sandbox launches; PR CI 49710516516 failed during replacement review. Corrective test revision 92f8f4944ad0a89740b0ffa2b713899827512f30 waits for enabled review controls and arms shutdown checks after child tests. Both corrective workflows passed (49711484388 and 49711491313); documentation revision bdf189a also passed (49711567650 and 49711574647). Phase 7.1 is closed. Audit: 13 findings (12 moderate, 1 high); remediation deferred to Phase 7.4.

## Phase 7.2 completed
Trusted job operation identity; explicit dataset producer, UUID/revision and tab/document/origin scope; transactional workflow/extension staging; finalization before success; identity-based result authorization; native save revalidation; committed Datasets workspace and operation status. Intermediate paired CI 49716991481 / 49717000101 verified 107/107 tests, native identical-content replacement, build, AppImage and sandbox launches. Final revision 5b3616fcefa8fd5272830832ef6442a1f259ed6c passed paired CI [49717725746](https://github.com/0xBokare/zero-brouser/actions/runs/49717725746) and [49717737024](https://github.com/0xBokare/zero-brouser/actions/runs/49717737024): 111/111 unit tests, native manual/workflow replacement, committed dataset workspace, navigation during native save rejects write, profile regression, build, sandboxed launches and AppImage. [AppImage](https://github.com/0xBokare/zero-brouser/actions/runs/49717737024/artifacts/16962062571). Phase 7.2 closed. See [dataset ownership](dataset-ownership.md). Version remains 0.0.1.

## Phase 7.3 — UI reliability verified
Revision 2917d99ebb2dd266a52c1b013281fb681083e227: paired [push 49719091068](https://github.com/0xBokare/zero-brouser/actions/runs/49719091068) / [PR 49719098129](https://github.com/0xBokare/zero-brouser/actions/runs/49719098129), 114/114 tests. Request generation/channel scopes, document-aware IPC and native dialog checks, identity-bound extension result state, accessible navigation and workspace controls. Native regression rejects stale tab/document dispatch, disables stale result actions and checks rapid workspace switches. Build, sandboxed launches, profile and dataset regressions passed. This is not an exhaustive accessibility or cross-platform audit.

## Phase 7.4 — verified internal hardening
8bc62c9 passed paired CI 49720982206/49720990840 with 119/119 tests and actual installed audit 10 moderate, zero high/critical (baseline 13). Native isolated TLS/hostname/untrusted-cert, private terminal/history, existing authorization and sandbox packaging checks passed. Internal review, privacy, dependency report written. Remaining packaging advisories and independent review remain public-release blockers.

## Phase 7.5 — onboarding, terminal and performance
The verified 8bc62c9 revision includes persisted first-run dismissal and reopened Help, explicit synthetic demo, registry examples, context-aware catalog completion, browser shortcuts, benchmark and native onboarding tests. Follow-up d4ed05a optimizes scan batching with drainage/order tests; paired validation passed. Final application revision d4ed05ad199e8f62fca5c45a041ba0b60a7db770 passed paired [push CI 49721385396](https://github.com/0xBokare/zero-brouser/actions/runs/49721385396) and [PR CI 49721390868](https://github.com/0xBokare/zero-brouser/actions/runs/49721390868): 121/121 unit tests, zero failures, all native dataset/export/UI/profile/privacy/HTTPS/onboarding gates, benchmark, production build, sandboxed launches and AppImage. [AppImage](https://github.com/0xBokare/zero-brouser/actions/runs/49721390868/artifacts/16963843405) · [Diagnostics](https://github.com/0xBokare/zero-brouser/actions/runs/49721390868/artifacts/16963738366).

Phase 7.5 implemented scope is verified. Scan median 290.51 to 131.73 ms on matching CPU models in separate CI runs (54.7% lower latency; runner variance applies). Phases 7.2–7.5 implementation and internal regression gates verified; no public alpha readiness claim. Remaining gates: 10 moderate packaging dependency findings, independent security and comprehensive accessibility reviews, physical low-end device/long-duration and cross-platform validation, artifact checksums/SBOM/provenance and maintainer release decisions. Version 0.0.1 retained.


## Final engineering / Phase 7.6 internal candidate

Verified application revision 662012f66ac941f58d37e103d3f44286b5166d82. [Push CI 49726485197](https://github.com/0xBokare/zero-brouser/actions/runs/49726485197) and [PR CI 49726492789](https://github.com/0xBokare/zero-brouser/actions/runs/49726492789) passed both build/check and artifact-retrieval jobs. Actual logs: 132/132 tests, zero failures; npm audit full and production zero; native desktop, isolated HTTPS, benchmark, build, sandboxed unpacked/extracted launch and graceful shutdown, SPDX 2.3 schema and all inventory checksums passed. PR build revision b4c4f2cd3dd5addba99a12fba3dc24ea8c28e305. [Candidate ZIP](https://github.com/0xBokare/zero-brouser/actions/runs/49726492789/artifacts/16966527331) contains Zero-Brouser-0.0.1-linux-x64.AppImage (127519224 bytes), SHA256SUMS, release-manifest.json, sbom.spdx.json, runtime-inventory.json, build-information.json, release-notes.md and npm-audit.json. Retrieved AppImage SHA-256: `07a2dc904972c5435313963efa2036ff16dc084b24ac2cb9c5ecc5a72cbb918d`. [Native screenshots and diagnostics](https://github.com/0xBokare/zero-brouser/actions/runs/49726492789/artifacts/16966118458).

300-cycle stability 49725886727 passed. Simulated alpha migration validated; actual 0.0.1 retained. No merge/tag/publication authorization. [Release readiness](release-readiness.md) controls remaining physical-device, independent security/accessibility, signing and complete native SBOM gates.
