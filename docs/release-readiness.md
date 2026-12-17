# Internal alpha candidate — engineering evidence and release blockers

Application 0.0.1; proposed 0.1.0-alpha.1. Draft PR #7; no merge/tag/publication approval. Baseline 3c3561c (121/121). This is an internal verification report, not public release approval.

Verified application revision 662012f66ac941f58d37e103d3f44286b5166d82. [Push CI 49726485197](https://github.com/0xBokare/zero-brouser/actions/runs/49726485197) and [PR CI 49726492789](https://github.com/0xBokare/zero-brouser/actions/runs/49726492789) passed both build/check and artifact-retrieval jobs. Actual logs: 132/132 tests, zero failures; npm audit full and production zero; native desktop, isolated HTTPS, benchmark, build, sandboxed unpacked/extracted launch and graceful shutdown, SPDX 2.3 schema and all inventory checksums passed. PR build revision b4c4f2cd3dd5addba99a12fba3dc24ea8c28e305. [Candidate ZIP](https://github.com/0xBokare/zero-brouser/actions/runs/49726492789/artifacts/16966527331) contains Zero-Brouser-0.0.1-linux-x64.AppImage (127519224 bytes), SHA256SUMS, release-manifest.json, sbom.spdx.json, runtime-inventory.json, build-information.json, release-notes.md and npm-audit.json. Retrieved AppImage SHA-256: `07a2dc904972c5435313963efa2036ff16dc084b24ac2cb9c5ecc5a72cbb918d`. [Native screenshots and diagnostics](https://github.com/0xBokare/zero-brouser/actions/runs/49726492789/artifacts/16966118458).

| Gate | Status | Evidence and remaining limitation | Maintainer approval |
|---|---|---|---|
| Existing Phase 7 behavior | Passed | 662012f, paired CI above, 132 tests and native regressions | Integration |
| Export/migration hardening | Passed | 81322bf paired 49724083361 / 49724092780 and final pair; atomic 0600 replacement, scope recheck, symlink refusal and exact-byte migration backup; OS write dispatch cannot be recalled | Integration |
| Supply-chain remediation | Passed | 7eed9ab adopted npm-generated Packager 20.3.1 lock, Electron 45.7.0 retained; 8e3c935 and final pair full/prod audit zero; pinned Actions, Electron ZIP and runtime digest. No claim of native runtime vulnerability absence | Release |
| Alpha compatibility | Passed (simulation) | 81322bf all six bundles, legacy quarantine, fresh approval, explicit enable and downgrade; actual app version stays 0.0.1 | Version bump |
| Native layout / About | Passed | 662012f final pair; four requested window sizes, runtime About, genuine screenshots | Acceptance |
| Targeted accessibility | Passed | 662012f final pair, 11 workspace/sidebar focus observations, all focused and no missing names in sampled controls; terminal exit implemented. Not full accessibility certification | Acceptance |
| Expanded HTTPS | Passed | 8e3c935 final pair; trusted, untrusted, mismatch, expired, trust removal, named-host mixed-content block, both redirect directions. Isolated fixtures only | Acceptance |
| Bounded stability | Passed | 8e3c935 run 49725886727: 300 cycles, zero failures; two logical CPU affinity, 15984 MiB host RAM, 161.8 s including idle; no leak-free claim | Acceptance |
| Artifact checksums/SPDX | Passed | 662012f final pair and retrieved artifact jobs; recognized schema and inventory verified. Native component inventory incomplete | Release |
| Packaged launch and shutdown | Passed | 662012f final pair: native window observed, clean exit for unpacked and extracted AppImage, sandbox retained | Acceptance |
| Dedicated internal candidate workflow | Pending | Exact revision input, reusable CI, fail-closed eligibility and no publishing job implemented; reusable build gates exercised by ordinary CI; manual dispatch not separately executed | Release |
| Native FUSE / Debian / Kali | Pending | Only extracted Ubuntu CI verified; physical distribution acceptance required | Acceptance |
| Windows/macOS | Not applicable | Unverified future platforms; excluded from Linux candidate | Future |
| Physical 2-core / 8 GB and extended soak | Pending | Procedure documented, no physical hardware result; longer memory follow-up needed | Acceptance |
| Comprehensive accessibility | Pending | Automated/native observations do not establish screen-reader, contrast, reduced-motion or scaling compliance across all states | Acceptance |
| Independent security review | Blocked | Internal engineering review only | Release |
| Signing/provenance | Blocked | Unsigned candidate; no authorized keys or attestation. Future trusted GitHub artifact attestation must bind verified digest and workflow, with narrowly scoped id-token/attestations permissions | Release |
| Complete native-component SBOM | Pending | Valid SPDX npm graph, renderer inventory and runtime top-level records not exhaustive Chromium native component/license inventory | Release |
| Integration/publication | Blocked | Stacked drafts; explicit maintainer decision required; no publish job | Explicit |

See [acceptance](maintainer-acceptance.md), [dependency remediation](dependency-remediation.md), [artifact verification](artifact-verification.md), [stability](stability-qualification.md), [upgrade/downgrade](upgrade-downgrade.md). Historical failures remain visible in CI: legacy SBOM dependency mismatch, SPDX comment schema correction, GTK timing and workspace focus. Final corrected application paired CI is green; any later source or integration change requires fresh verification.

## Phase 10 status
Approved Phase 9 baseline 0424c6e19955eca0228eb6326bc4ea538759ca6d: 147/147 tests, 10 native stages, full/prod npm audits zero, verified candidate and checksum. Phase 10 CI is reported at exact revision in draft PR #10. The preceding sections describe historical evidence, not current qualification. [Compatibility](browser-compatibility.md), [physical acceptance](physical-testing.md), [internal security review](security-review-phase-10.md) and [stacked integration](integration-plan.md) define remaining gates. No public release, signing or version change. Native-component inventory/provenance and independent review remain incomplete.

## Final Phase 10 baseline and Phase 10.1
Verified 7cbbf06c6bfefd5a7ba23461e48324671612bfb2; 153 tests, 12 native stages, 300 cycles, audit zero, profile/TLS/sandbox/SBOM/retrieved checksum. Push 49777244312, PR 49777257023, stability 49777244278; complete candidate artifact 16987793156, AppImage SHA256 48eacf4362eff16c68c4a200cefabd9f54bb520a877c1070121a8c068a2b2ab1. Earlier pending statements are historical. Phase 10.1 current-head native qualification separate; do not publish failed or in-progress builds. Phase 10.2 physical acceptance, legal and independent security review, native inventory, provenance/signing and sequential authorized integration are release gates.

## Current final-acceptance baseline

Phase 10.1 de290296eee5befaaebc5a288ef469f46144309d exact push 49799309914 and PR 49799322033 passed; extended 49799309911 passed four PDF probes. 163 tests, 27 native stages, four restart checks, 12 repeated downloads, profile/sandbox/package/SPDX/retrieval. Candidate 16999023056, prior SHA256 f434968e83819f2c76c3974d528c99c29c4e2c70c2708bc5ae5c74876ffdf1a5. Stability 300/300 at b41966cd (not new changes). Phase 10.2 draft is partial; no new qualified artifact, hardware evidence, independent reviews or release authorization at source-writing time. See phase-10.2.md and audit for current gates.

## Current Phase 10.3 freeze

Authoritative status: phase-10.3.md. f7479c4 baseline passed but Electron 45.8.0 security upgrade requires new qualification. Product remains 0.0.1, no alpha version bump. No public release, merge, signing or rename.

## Approved alpha scope decision — 2026-12-17

Maintainer decision recorded 2026-12-17 (0xBokare): camera, microphone and geolocation are explicitly deferred for the first alpha of 0xOwl 0.0.1. Production access remains denied in normal and private sessions; no provider, credentials, synthetic devices or coordinates are enabled. This is a scope decision, not positive-device qualification or a waiver of denial regressions. Reopening requires separate approval and safe lifecycle qualification. No authorization to merge, rename, sign, attest, tag or publish.

These deferrals remove positive camera/microphone/geolocation qualification from first-alpha gates, but not production default-denial regression requirements. All other release gates remain in effect; see phase-10.3.md.
