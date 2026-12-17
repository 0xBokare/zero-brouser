# Detailed baseline Markdown audit

Exact Phase 10.3 source `f68ac8bc91ccbbd38c760f28abd06f7789fcc7c9`. The [documentation validation run 49969950884](https://github.com/0xBokare/zero-brouser/actions/runs/49969950884) read all 102 tracked root/docs Markdown bodies and produced this table. It found 74 files with one or more lexical review flags and zero detected broken local paths/anchors by the lightweight checker. Length and headings are completeness proxies; duplicate titles are not a complete semantic duplication assessment. Old names and pending statements in historical reports may be intentional. No external URL availability or full semantic correctness claim. See [inventory and classifications](documentation-audit.md).

| Path | Heading | Characters / sections | Review flags | Duplicate title | Missing local target / anchor |
|---|---|---|---|---|---|
| CHANGELOG.md | Changelog | 10873 / 20 | legacy branding, revision-sensitive status, historical runtime/branch, no inline screenshot | — | — |
| CODE_OF_CONDUCT.md | Code of conduct | 653 / 0 | — | — | — |
| CONTRIBUTING.md | Contributing to 0xOwl | 862 / 0 | revision-sensitive status | — | — |
| README.md | 0xOwl | 10829 / 13 | legacy branding, revision-sensitive status, historical runtime/branch, no inline screenshot | — | — |
| ROADMAP.md | Roadmap | 7848 / 14 | legacy branding, revision-sensitive status, historical runtime/branch | — | — |
| SECURITY.md | Security | 9451 / 10 | revision-sensitive status, historical runtime/branch | — | — |
| THIRD_PARTY_NOTICES.md | Third-party notices — inventory preparation | 5706 / 4 | revision-sensitive status, historical runtime/branch | — | — |
| docs/accessibility.md | Accessibility assessment — engineering targets | 2571 / 2 | revision-sensitive status, no inline screenshot | — | — |
| docs/action-recorder.md | Action recorder | 980 / 0 | — | — | — |
| docs/adr-0001-script-runtime.md | ADR 0001 — Isolated script execution (deferred) | 4180 / 1 | revision-sensitive status | — | — |
| docs/architecture.md | Architecture | 6807 / 8 | revision-sensitive status | — | — |
| docs/artifact-verification.md | Verify an internal candidate | 1259 / 0 | revision-sensitive status | — | — |
| docs/authorized-testing.md | Authorized local testing | 1833 / 0 | — | — | — |
| docs/automation-api.md | Shared automation API v1 | 684 / 0 | — | — | — |
| docs/automation-permissions.md | Automation permissions | 4111 / 4 | revision-sensitive status | — | — |
| docs/branding.md | 0xOwl identity | 4066 / 2 | legacy branding, revision-sensitive status, no inline screenshot | — | — |
| docs/browser-compatibility.md | Browser compatibility — Phase 10 | 12133 / 5 | legacy branding, revision-sensitive status, no inline screenshot | — | — |
| docs/browser-interface.md | Browser interface | 1925 / 1 | — | — | — |
| docs/clipboard-behavior.md | Clipboard behavior | 3381 / 3 | legacy branding, revision-sensitive status | — | — |
| docs/cookie-analysis.md | Cookie analysis | 966 / 0 | — | — | — |
| docs/data-export.md | Data export | 1397 / 1 | — | — | — |
| docs/data-extraction.md | Data extraction | 1505 / 1 | — | — | — |
| docs/dataset-ownership.md | Dataset ownership and lifecycle (Phase 7.2) | 5967 / 5 | legacy branding | — | — |
| docs/dependency-audit.md | Dependency audit (15 December 2026) | 7463 / 5 | legacy branding, revision-sensitive status, historical runtime/branch | — | — |
| docs/dependency-remediation.md | Dependency remediation — Phase 7.4 | 12344 / 5 | legacy branding, revision-sensitive status, historical runtime/branch | — | — |
| docs/download-manager.md | Native download manager | 3087 / 0 | — | — | — |
| docs/dynamic-dom.md | Dynamic DOM monitoring | 1104 / 0 | — | — | — |
| docs/element-engine.md | Element engine | 2061 / 1 | revision-sensitive status | — | — |
| docs/element-targeting.md | Element targeting | 900 / 0 | revision-sensitive status | — | — |
| docs/extension-development.md | Create a local declarative extension | 1837 / 0 | — | — | — |
| docs/extension-manager.md | Extension Manager | 1884 / 1 | — | — | — |
| docs/extension-manifest.md | Manifest v1 | 1754 / 1 | — | — | — |
| docs/extension-package-format.md | Local package format | 1766 / 1 | — | — | — |
| docs/extension-permissions.md | Permissions and approvals | 2533 / 2 | revision-sensitive status | — | — |
| docs/extension-sdk.md | 0xOwl SDK v1 | 2659 / 1 | — | — | — |
| docs/extension-security.md | Extension security model | 1948 / 1 | revision-sensitive status | — | — |
| docs/frame-automation.md | Frame automation | 731 / 0 | — | — | — |
| docs/geolocation.md | Geolocation — provider and privacy gate | 3554 / 2 | revision-sensitive status | — | — |
| docs/getting-started.md | Getting started | 1016 / 1 | — | — | — |
| docs/har-export.md | Zero Network export (HAR deferred) | 734 / 0 | revision-sensitive status | — | — |
| docs/independent-security-review.md | Independent security review package — preparation | 2963 / 1 | revision-sensitive status, no inline screenshot | — | — |
| docs/installation.md | Installation — current internal branch | 1711 / 1 | revision-sensitive status, historical runtime/branch | — | — |
| docs/integration-plan.md | Stacked integration plan — authorization required | 6045 / 4 | legacy branding, revision-sensitive status, historical runtime/branch | — | — |
| docs/known-issues.md | Known issues and unverified areas | 4047 / 4 | revision-sensitive status, historical runtime/branch | — | — |
| docs/legal-and-naming-review.md | Legal and naming review — preliminary, 2026-12-16 | 2893 / 1 | legacy branding, revision-sensitive status | — | — |
| docs/linux-sandbox.md | Linux sandbox troubleshooting | 1143 / 0 | revision-sensitive status | — | — |
| docs/maintainer-acceptance.md | Maintainer acceptance — not yet signed off | 8374 / 9 | legacy branding, revision-sensitive status, historical runtime/branch | — | — |
| docs/media-permissions.md | Media permissions — release gate | 4744 / 2 | revision-sensitive status, historical runtime/branch | — | — |
| docs/native-component-inventory.md | Native component inventory — Phase 10.2 | 5814 / 4 | legacy branding, revision-sensitive status, historical runtime/branch | — | — |
| docs/network-inspector.md | Network Inspector | 1554 / 0 | revision-sensitive status | — | — |
| docs/network-privacy.md | Network privacy | 1339 / 0 | no inline screenshot | — | — |
| docs/performance-benchmark.md | Native synthetic performance benchmark | 5070 / 2 | legacy branding, revision-sensitive status, historical runtime/branch, no inline screenshot | — | — |
| docs/phase-10.1.md | Phase 10.1 — Essential browser functionality (draft) | 3945 / 1 | legacy branding, revision-sensitive status | — | — |
| docs/phase-10.2-audit.md | Phase 10.2 audit — 2026-12-16 | 4154 / 2 | legacy branding, revision-sensitive status, historical runtime/branch, no inline screenshot | — | — |
| docs/phase-10.2.md | Phase 10.2 — final acceptance (draft) | 5679 / 4 | legacy branding, revision-sensitive status | — | — |
| docs/phase-10.3.md | Phase 10.3 — authoritative acceptance matrix | 8024 / 2 | legacy branding, revision-sensitive status | — | — |
| docs/phase-10.md | Phase 10 — browser compatibility, stabilization and integration | 1932 / 1 | legacy branding, revision-sensitive status, historical runtime/branch, no inline screenshot | — | — |
| docs/phase-2.2.md | Phase 2.2 migration log | 3095 / 0 | legacy branding, revision-sensitive status, historical runtime/branch, no inline screenshot | — | — |
| docs/phase-3.md | Phase 3 candidate | 6371 / 2 | legacy branding, revision-sensitive status | — | — |
| docs/phase-4.md | Phase 4 candidate — declarative runtime first | 6102 / 1 | revision-sensitive status, no inline screenshot | — | — |
| docs/phase-5.md | Phase 5 candidate — network and security | 1718 / 0 | revision-sensitive status, no inline screenshot | — | — |
| docs/phase-6.md | Phase 6 — Zero Extensions SDK | 1571 / 0 | revision-sensitive status, no inline screenshot | — | — |
| docs/phase-7.md | Phase 7 — Alpha hardening | 8948 / 9 | legacy branding, revision-sensitive status, no inline screenshot | — | — |
| docs/phase-8-ui-audit.md | Phase 8.1 — UI and architecture audit | 4685 / 3 | legacy branding, revision-sensitive status, no inline screenshot | — | — |
| docs/phase-8.md | Phase 8 — native browser experience | 7525 / 6 | legacy branding, revision-sensitive status, no inline screenshot | — | — |
| docs/phase-9.md | Phase 9 — Official 0xOwl identity | 9044 / 10 | legacy branding, revision-sensitive status, no inline screenshot | — | — |
| docs/physical-acceptance-phase-10.2.md | Physical acceptance — maintainer procedure | 3088 / 0 | revision-sensitive status | — | — |
| docs/physical-acceptance-phase-10.3.md | Phase 10.3 — physical acceptance package (not tested) | 3677 / 0 | legacy branding, revision-sensitive status, historical runtime/branch, no inline screenshot | — | — |
| docs/physical-testing.md | Physical and accessibility acceptance | 4864 / 3 | revision-sensitive status, no inline screenshot | — | — |
| docs/printing.md | Native printing — supported scope | 4898 / 4 | legacy branding, revision-sensitive status | — | — |
| docs/privacy-and-data-retention.md | Privacy and retention | 4619 / 2 | no inline screenshot | — | — |
| docs/privileged-ipc-inventory.md | Privileged IPC inventory — Phase 10.3 | 3620 / 0 | — | — | — |
| docs/rebranding-migration.md | Rebranding and compatibility | 1888 / 0 | legacy branding | — | — |
| docs/release-notes-draft.md | 0xOwl 0.1.0-alpha.1 — draft, not published | 1932 / 1 | revision-sensitive status, no inline screenshot | — | — |
| docs/release-plan.md | Release plan | 2120 / 2 | revision-sensitive status, no inline screenshot | — | — |
| docs/release-provenance.md | Release provenance and signing — proposed policy | 3939 / 2 | legacy branding, revision-sensitive status | — | — |
| docs/release-readiness.md | Internal alpha candidate — engineering evidence and release blockers | 8347 / 5 | legacy branding, revision-sensitive status, historical runtime/branch, no inline screenshot | — | — |
| docs/runtime-vulnerability-review.md | Runtime vulnerability review — 2026-12-17 | 3149 / 1 | revision-sensitive status, historical runtime/branch | — | — |
| docs/script-editor.md | Editor status | 829 / 1 | revision-sensitive status | — | — |
| docs/script-isolation.md | Script isolation decision | 1255 / 1 | — | — | — |
| docs/scripting-api.md | Scripting API status | 843 / 1 | — | — | — |
| docs/security-findings.md | Findings and evidence | 835 / 0 | — | — | — |
| docs/security-headers.md | Header observations | 1125 / 0 | — | — | — |
| docs/security-reporting.md | Reporting | 1131 / 0 | — | — | — |
| docs/security-review-phase-10.1.md | Phase 10.1 internal security review | 3163 / 0 | revision-sensitive status, historical runtime/branch | — | — |
| docs/security-review-phase-10.2.md | Phase 10.2 internal security assessment — preliminary | 4481 / 2 | revision-sensitive status, historical runtime/branch | — | — |
| docs/security-review-phase-10.3.md | Phase 10.3 internal security assessment | 3891 / 1 | revision-sensitive status | — | — |
| docs/security-review-phase-10.md | Phase 10 internal threat-model review | 3264 / 0 | revision-sensitive status, historical runtime/branch | — | — |
| docs/security-review-phase-7.md | Phase 7 internal security review | 7077 / 4 | revision-sensitive status | — | — |
| docs/security-workspace.md | Security workspace | 1609 / 0 | — | — | — |
| docs/session-restoration.md | Optional browser session restoration | 1597 / 0 | — | — | — |
| docs/stability-qualification.md | Stability qualification | 3691 / 2 | legacy branding, historical runtime/branch | — | — |
| docs/terminal-reference.md | Terminal reference | 9765 / 10 | legacy branding, revision-sensitive status | — | — |
| docs/testing.md | Testing | 27608 / 16 | legacy branding, revision-sensitive status, historical runtime/branch, no inline screenshot | — | — |
| docs/threat-model.md | Threat model | 12488 / 11 | revision-sensitive status, historical runtime/branch | — | — |
| docs/troubleshooting.md | Troubleshooting | 1383 / 0 | revision-sensitive status, historical runtime/branch | — | — |
| docs/ui-design-system.md | 0xOwl interface system | 1450 / 0 | no inline screenshot | — | — |
| docs/upgrade-downgrade.md | Upgrade and downgrade | 1547 / 0 | — | — | — |
| docs/website-permissions.md | Website permissions | 2093 / 1 | revision-sensitive status | — | — |
| docs/workflow-engine.md | Workflow engine | 2141 / 2 | — | — | — |
| docs/workflow-format.md | Workflow format v1 | 2191 / 1 | — | — | — |
| docs/workspace-management.md | Workspace management | 1676 / 0 | revision-sensitive status | — | — |
