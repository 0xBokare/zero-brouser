# Phase 10 internal threat-model review

Internal source/fixture review only; independent review and real-device assessment remain required.

| Surface | Control / finding | Remaining verification |
|---|---|---|
| Remote pages | Isolated sandboxed guest; no Node or unrestricted host execution | Hostile real-site testing |
| IPC/preload | Exact sender/frame/role, typed requests, narrow API, bounded input | Independent audit of all channels |
| Floating tools | Own window/role; main-only actions rejected; teardown | Physical focus/Wayland |
| Navigation/TLS | HTTP(S) only, no certificate bypass, existing redirect/mixed content regressions | Public HTTPS behavior |
| Downloads/uploads | General download restricted; no arbitrary file bridge; exports reviewed | User upload compatibility |
| Permissions | Default deny; no global new grants | Real sites |
| Clipboard | Focus/context-bound actions, synthetic tests, no clipboard logging | Wayland and multi-display |
| File exports | Existing review, atomic write, identity recheck | Real filesystem/platform behavior |
| Profiles/private | Stable legacy identity, separate ephemeral private session, offline rollback | Actual device backup/restore |
| Automation/workflows | Ordered reviewed steps, exact origin/tab/document, bounded execution, cancellation; ephemeral plan HMAC, semantic identity recheck | Semantic selectors cannot establish business meaning or durable node identity |
| Extensions | Declarative capabilities, manifest digest, bounded runs; no guest JS runtime | Independent review |
| Exhaustion/shutdown | Existing bounds, cancellation, process/window disposal and bounded soak | Longer actual device workload |
| Supply chain | Pinned npm/Electron/Actions and lock validation, full/prod npm audit, SPDX SBOM and upstream asset checksums | Chromium/native inventory completeness and signing/provenance |

Find-in-page is a native browser action, main-only scoped to the active document; bounded text, stale results discarded, no persisted query history. Link context action validates captured HTTP(S) URL and scope, preserves privacy mode and does not enable popup or external protocol access. No unrestricted CDP, shell, file API, executable guest JS or permission bypass.

Workflow plan commitment uses an ephemeral main-process key so the displayed digest does not expose bound values. Approval is short-lived; exact plan and scope must still match, semantic AX role/name is checked again before actions, revocation invalidates pending approval and aborts active workflow. Ambiguous/stale targets fail closed. Independent click/typing/selection/keyboard confirmations are retained: semantic re-resolution alone cannot prove the same live node or the consequences of a submission. Do not batch-authorize purchases, credentials, disclosure or irreversible actions.

Dependency evidence is revision-specific. Approved Phase 9 full and production npm audits reported zero; this is not native CVE clearance. Pinned Electron 45.7.0 / Chromium 156.0.8078.129 / Node 24.23.0. Review official Electron releases/security notices and Chromium advisories before distribution; no unreviewed dependency update. Native third-party inventory, attestation/signing and independent review remain open.
