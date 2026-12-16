# Phase 10.2 internal security assessment — preliminary

Not an independent assessment. Source baseline de290296eee5befaaebc5a288ef469f46144309d; changes on draft branch require exact-head verification.

| ID | Surface and observation | Severity / status | Reproduction and remediation |
|---|---|---|---|
| S102-01 | Media/location are default-denied; native active-use and termination semantics unestablished | High if enabled without these controls; release gate open, no confirmed bypass | Request media/geolocation on local fixture, inspect actual track/watch; new denial regressions; keep denied until approved lifecycle and real indicators verified |
| S102-02 | PDF viewer print-dialog cancellation passed; page print and queue output/security unqualified | Medium review gap, open | Local HTML/PDF, test native confirmation, stale tab, script window.print and background requests; require actual output before qualification |
| S102-03 | Existing inventory omits actual distributed native file hashes/component completeness | Medium supply-chain coverage gap, partial remediation | Compare extracted AppImage files, verify prefix and digest; new inventory hashes actual distributed files, no exhaustive native licenses implied; exact CI pending |
| S102-04 | Prior green npm audits don't cover runtime vulnerabilities | High release review gate, open | Read exact runtime versions from candidate; review upstream advisory ranges and native library versions before acceptance |
| S102-05 | Notification-only request/check shared policy, document/epoch, default deny, secure origin; guest sandbox/context isolation and disabled Node observed | Informational; inspected subset | Inspect src/main/browser/site-permissions.cjs, src/main/sessions/security.cjs, src/main.cjs; test unknown, embedded frame, stale, cross-origin and private contexts |
| S102-06 | Independent audit and physical acceptance absent | Release blocker, external | Use independent-security-review.md and physical-acceptance-phase-10.2.md; attach actual evidence |

No assertion of no Critical/High vulnerabilities. Comprehensive source/IPC audit, TLS, redirects, popup, downloads, staging, profile, private, file chooser, PDF, clipboard, workflow/extension, CDP, resource exhaustion, shutdown and release infrastructure review must be completed against final revision. Existing tests and reviews are historical evidence; do not classify them as new verification.

On 2026-12-16, official Electron [release metadata](https://releases.electronjs.org/release/v45.7.0) and [release list](https://releases.electronjs.org/release) report 45.7.0 with Chromium 156.0.8078.129 and Node 24.23.0; [schedule](https://releases.electronjs.org/schedule) lists Electron 45 support through April 2027 (subject to change). Cross-check packaged actual values. Review [Electron advisories](https://github.com/electron/electron/security/advisories), [Chromium releases](https://chromereleases.googleblog.com/), [Node security](https://nodejs.org/en/blog/vulnerability), AppImage type2-runtime advisories and identifiable native libraries; no full CVE reconciliation or upgrade performed here. Official [security guide](https://www.electronjs.org/docs/latest/tutorial/security/) emphasizes runtime plus dependencies and application. No claim that zero npm audit findings proves runtime safety.

## Print action implementation follow-up

S102-02 partial remediation: browser-only scoped confirmation, active document and URL revalidation, single pending native job, non-silent options, no printer IPC or automation route. Unit and native cancellation regressions added. Actual output, website-initiated dialog behavior, post-dispatch native job lifecycle and full negative native qualification remain open. Do not infer security from source alone.

## 2026-12-16 continuation

Fixed out-of-scope active-tab eligibility callback, bound print menu dispatch to captured document and focused chrome, blocked chrome session default permissions/downloads and navigation redirects, added outsider IPC probes for exact-context print and site reset. Print lifecycle handles missing printer, native failure and destroyed contents, and explicitly reviewed PDF save. Native media/location probes demonstrate existing streams/watches continue after permission-policy removal; production denial retained. These are targeted remediations, not comprehensive independent audit. New exact-head CI and manual adversarial review remain mandatory.
