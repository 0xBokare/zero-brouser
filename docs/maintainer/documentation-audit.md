# Documentation audit

Baseline: `f68ac8bc91ccbbd38c760f28abd06f7789fcc7c9`, 102 tracked root/docs Markdown files. Prior README mixed current guidance with multiple historical milestones, pointed at a stale development branch and did not expose a central documentation index. The old terminal reference began with obsolete feature restrictions and a retired prompt. Installation and root security policy also contained historical status as if current. These have been replaced by current guides while original exact bytes remain in Git history. Existing phase and review reports retain their original paths.

## Verified baseline audit result

[Detailed 102-file audit](baseline-markdown-audit.md) records actual headings, character and section counts, lexical flags, duplicate headings and local target results. Run 49969950884 passed: 102 baseline files read; 74 flagged; zero detected local link failures. Current docs validation checked 153 Markdown files (57 maintained), 126 command entries and capabilities, 39 prompt examples, 15 lifecycle diagrams and eight screenshot hashes, with zero detected link/check errors. This is not a complete manual semantic review.

## Inventory and classification

Path and category below are based on the exact Git tree. The detailed automated audit reads every baseline Markdown file from Git and reports headings, sizes, candidate legacy/stale text, duplicate titles, broken local links/anchors and image paths. Run `node scripts/docs-check.cjs --baseline` (requires baseline commit in local history) and inspect `test-diagnostics/docs-audit.json` / Markdown report. Lexical flags do not establish semantic correctness; human line-by-line review of every legacy document remains a separate gate. External links are not fetched. Current guides supersede obsolete statements; historical data remains revision-bound.

| Path | Category / audience | Recommendation |
|---|---|---|
| [CHANGELOG.md](../../CHANGELOG.md) | User / project | Use current guide/index; review flagged drift |
| [CODE_OF_CONDUCT.md](../../CODE_OF_CONDUCT.md) | User / project | Use current guide/index; review flagged drift |
| [CONTRIBUTING.md](../../CONTRIBUTING.md) | User / project | Use current guide/index; review flagged drift |
| [README.md](../../README.md) | User / project | Use current guide/index; review flagged drift |
| [ROADMAP.md](../../ROADMAP.md) | User / project | Use current guide/index; review flagged drift |
| [SECURITY.md](../../SECURITY.md) | User / project | Use current guide/index; review flagged drift |
| [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md) | User / project | Use current guide/index; review flagged drift |
| [docs/accessibility.md](../accessibility.md) | User / project | Use current guide/index; review flagged drift |
| [docs/action-recorder.md](../action-recorder.md) | User / project | Use current guide/index; review flagged drift |
| [docs/adr-0001-script-runtime.md](../adr-0001-script-runtime.md) | Decision | Use current guide/index; review flagged drift |
| [docs/architecture.md](../architecture.md) | Developer | Use current guide/index; review flagged drift |
| [docs/artifact-verification.md](../artifact-verification.md) | Release / maintainer | Use current guide/index; review flagged drift |
| [docs/authorized-testing.md](../authorized-testing.md) | Security | Use current guide/index; review flagged drift |
| [docs/automation-api.md](../automation-api.md) | Reference | Use current guide/index; review flagged drift |
| [docs/automation-permissions.md](../automation-permissions.md) | Security | Use current guide/index; review flagged drift |
| [docs/branding.md](../branding.md) | User / project | Use current guide/index; review flagged drift |
| [docs/browser-compatibility.md](../browser-compatibility.md) | Release / maintainer | Use current guide/index; review flagged drift |
| [docs/browser-interface.md](../browser-interface.md) | User / project | Use current guide/index; review flagged drift |
| [docs/clipboard-behavior.md](../clipboard-behavior.md) | User / project | Use current guide/index; review flagged drift |
| [docs/cookie-analysis.md](../cookie-analysis.md) | Security | Use current guide/index; review flagged drift |
| [docs/data-export.md](../data-export.md) | User / project | Use current guide/index; review flagged drift |
| [docs/data-extraction.md](../data-extraction.md) | User / project | Use current guide/index; review flagged drift |
| [docs/dataset-ownership.md](../dataset-ownership.md) | User / project | Use current guide/index; review flagged drift |
| [docs/dependency-audit.md](../dependency-audit.md) | Release / maintainer | Use current guide/index; review flagged drift |
| [docs/dependency-remediation.md](../dependency-remediation.md) | Security | Use current guide/index; review flagged drift |
| [docs/download-manager.md](../download-manager.md) | User / project | Use current guide/index; review flagged drift |
| [docs/dynamic-dom.md](../dynamic-dom.md) | User / project | Use current guide/index; review flagged drift |
| [docs/element-engine.md](../element-engine.md) | Developer | Use current guide/index; review flagged drift |
| [docs/element-targeting.md](../element-targeting.md) | User / project | Use current guide/index; review flagged drift |
| [docs/extension-development.md](../extension-development.md) | Developer | Use current guide/index; review flagged drift |
| [docs/extension-manager.md](../extension-manager.md) | User / project | Use current guide/index; review flagged drift |
| [docs/extension-manifest.md](../extension-manifest.md) | Reference | Use current guide/index; review flagged drift |
| [docs/extension-package-format.md](../extension-package-format.md) | Reference | Use current guide/index; review flagged drift |
| [docs/extension-permissions.md](../extension-permissions.md) | Security | Use current guide/index; review flagged drift |
| [docs/extension-sdk.md](../extension-sdk.md) | Developer | Use current guide/index; review flagged drift |
| [docs/extension-security.md](../extension-security.md) | Security | Use current guide/index; review flagged drift |
| [docs/frame-automation.md](../frame-automation.md) | User / project | Use current guide/index; review flagged drift |
| [docs/geolocation.md](../geolocation.md) | Security | Use current guide/index; review flagged drift |
| [docs/getting-started.md](../getting-started.md) | User / project | Use current guide/index; review flagged drift |
| [docs/har-export.md](../har-export.md) | User / project | Use current guide/index; review flagged drift |
| [docs/independent-security-review.md](../independent-security-review.md) | Security | Use current guide/index; review flagged drift |
| [docs/installation.md](../installation.md) | User / project | Use current guide/index; review flagged drift |
| [docs/integration-plan.md](../integration-plan.md) | Release / maintainer | Use current guide/index; review flagged drift |
| [docs/known-issues.md](../known-issues.md) | User / project | Use current guide/index; review flagged drift |
| [docs/legal-and-naming-review.md](../legal-and-naming-review.md) | User / project | Use current guide/index; review flagged drift |
| [docs/linux-sandbox.md](../linux-sandbox.md) | User / project | Use current guide/index; review flagged drift |
| [docs/maintainer-acceptance.md](../maintainer-acceptance.md) | Release / maintainer | Use current guide/index; review flagged drift |
| [docs/media-permissions.md](../media-permissions.md) | Security | Use current guide/index; review flagged drift |
| [docs/native-component-inventory.md](../native-component-inventory.md) | Release / maintainer | Use current guide/index; review flagged drift |
| [docs/network-inspector.md](../network-inspector.md) | User / project | Use current guide/index; review flagged drift |
| [docs/network-privacy.md](../network-privacy.md) | Security | Use current guide/index; review flagged drift |
| [docs/performance-benchmark.md](../performance-benchmark.md) | Release / maintainer | Use current guide/index; review flagged drift |
| [docs/phase-10.1.md](../phase-10.1.md) | Historical / acceptance | Preserve exact evidence and index |
| [docs/phase-10.2-audit.md](../phase-10.2-audit.md) | Historical / acceptance | Preserve exact evidence and index |
| [docs/phase-10.2.md](../phase-10.2.md) | Historical / acceptance | Preserve exact evidence and index |
| [docs/phase-10.3.md](../phase-10.3.md) | Historical / acceptance | Preserve exact evidence and index |
| [docs/phase-10.md](../phase-10.md) | Historical / acceptance | Preserve exact evidence and index |
| [docs/phase-2.2.md](../phase-2.2.md) | Historical / acceptance | Preserve exact evidence and index |
| [docs/phase-3.md](../phase-3.md) | Historical / acceptance | Preserve exact evidence and index |
| [docs/phase-4.md](../phase-4.md) | Historical / acceptance | Preserve exact evidence and index |
| [docs/phase-5.md](../phase-5.md) | Historical / acceptance | Preserve exact evidence and index |
| [docs/phase-6.md](../phase-6.md) | Historical / acceptance | Preserve exact evidence and index |
| [docs/phase-7.md](../phase-7.md) | Historical / acceptance | Preserve exact evidence and index |
| [docs/phase-8-ui-audit.md](../phase-8-ui-audit.md) | Historical / acceptance | Preserve exact evidence and index |
| [docs/phase-8.md](../phase-8.md) | Historical / acceptance | Preserve exact evidence and index |
| [docs/phase-9.md](../phase-9.md) | Historical / acceptance | Preserve exact evidence and index |
| [docs/physical-acceptance-phase-10.2.md](../physical-acceptance-phase-10.2.md) | Historical / acceptance | Preserve exact evidence and index |
| [docs/physical-acceptance-phase-10.3.md](../physical-acceptance-phase-10.3.md) | Historical / acceptance | Preserve exact evidence and index |
| [docs/physical-testing.md](../physical-testing.md) | Release / maintainer | Use current guide/index; review flagged drift |
| [docs/printing.md](../printing.md) | User / project | Use current guide/index; review flagged drift |
| [docs/privacy-and-data-retention.md](../privacy-and-data-retention.md) | Security | Use current guide/index; review flagged drift |
| [docs/privileged-ipc-inventory.md](../privileged-ipc-inventory.md) | Release / maintainer | Use current guide/index; review flagged drift |
| [docs/rebranding-migration.md](../rebranding-migration.md) | User / project | Use current guide/index; review flagged drift |
| [docs/release-notes-draft.md](../release-notes-draft.md) | Release / maintainer | Use current guide/index; review flagged drift |
| [docs/release-plan.md](../release-plan.md) | Release / maintainer | Use current guide/index; review flagged drift |
| [docs/release-provenance.md](../release-provenance.md) | Release / maintainer | Use current guide/index; review flagged drift |
| [docs/release-readiness.md](../release-readiness.md) | Release / maintainer | Use current guide/index; review flagged drift |
| [docs/runtime-vulnerability-review.md](../runtime-vulnerability-review.md) | User / project | Use current guide/index; review flagged drift |
| [docs/script-editor.md](../script-editor.md) | User / project | Use current guide/index; review flagged drift |
| [docs/script-isolation.md](../script-isolation.md) | Developer | Use current guide/index; review flagged drift |
| [docs/scripting-api.md](../scripting-api.md) | Reference | Use current guide/index; review flagged drift |
| [docs/security-findings.md](../security-findings.md) | Security | Use current guide/index; review flagged drift |
| [docs/security-headers.md](../security-headers.md) | Security | Use current guide/index; review flagged drift |
| [docs/security-reporting.md](../security-reporting.md) | Security | Use current guide/index; review flagged drift |
| [docs/security-review-phase-10.1.md](../security-review-phase-10.1.md) | Historical / acceptance | Preserve exact evidence and index |
| [docs/security-review-phase-10.2.md](../security-review-phase-10.2.md) | Historical / acceptance | Preserve exact evidence and index |
| [docs/security-review-phase-10.3.md](../security-review-phase-10.3.md) | Historical / acceptance | Preserve exact evidence and index |
| [docs/security-review-phase-10.md](../security-review-phase-10.md) | Historical / acceptance | Preserve exact evidence and index |
| [docs/security-review-phase-7.md](../security-review-phase-7.md) | Historical / acceptance | Preserve exact evidence and index |
| [docs/security-workspace.md](../security-workspace.md) | Security | Use current guide/index; review flagged drift |
| [docs/session-restoration.md](../session-restoration.md) | User / project | Use current guide/index; review flagged drift |
| [docs/stability-qualification.md](../stability-qualification.md) | Release / maintainer | Use current guide/index; review flagged drift |
| [docs/terminal-reference.md](../terminal-reference.md) | Reference | Use current guide/index; review flagged drift |
| [docs/testing.md](../testing.md) | Developer | Use current guide/index; review flagged drift |
| [docs/threat-model.md](../threat-model.md) | Security | Use current guide/index; review flagged drift |
| [docs/troubleshooting.md](../troubleshooting.md) | User / project | Use current guide/index; review flagged drift |
| [docs/ui-design-system.md](../ui-design-system.md) | User / project | Use current guide/index; review flagged drift |
| [docs/upgrade-downgrade.md](../upgrade-downgrade.md) | Release / maintainer | Use current guide/index; review flagged drift |
| [docs/website-permissions.md](../website-permissions.md) | Security | Use current guide/index; review flagged drift |
| [docs/workflow-engine.md](../workflow-engine.md) | Developer | Use current guide/index; review flagged drift |
| [docs/workflow-format.md](../workflow-format.md) | Reference | Use current guide/index; review flagged drift |
| [docs/workspace-management.md](../workspace-management.md) | User / project | Use current guide/index; review flagged drift |

## Quality policy

The strict check validates new/maintained Markdown paths, local links/images/anchors, current command rows against registry registration source, prompt examples, required index links and stale brand names in current pages. Legacy paths/anchors are reported separately, not silently represented as fixed. Root documents and categorized guides are current. No unrelated application code or version change. Screenshots require actual pixel review before publishing. See [history](../history/README.md) and [current candidate](../release/current-candidate.md).
