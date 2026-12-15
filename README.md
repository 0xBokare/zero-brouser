# Zero Brouser

**Browse. Script. Automate. Investigate.**

Experimental open-source Chromium browser by [0xBokare](https://github.com/0xBokare). Phase 2 candidate, not a stable release.

## Start

Node.js 22+, npm and a Linux desktop required. Run `npm ci` then `npm start`. Start the fixture with `python3 -m http.server 8000 --bind 127.0.0.1 --directory demo`. In Zero Terminal: `open http://127.0.0.1:8000`, `page scan`, `fill "Name" "Example User"`, `click "Submit"`, `extract text`. Type `help` for the current registry.

## Architecture

UI → restricted preload → sender-checked IPC → registry/executor → tab controller / isolated-world CDP → sandboxed Chromium. References are tab/document/scan scoped and never reused within a session. Scans return metadata and ambiguous matches rather than guessing. Native input dispatch is limited to supported top-level elements. External mutations ask for approval. Private tabs use separate in-memory partitions. The inspector is a scan snapshot, not live DOM monitoring.

## Validation

The original commit a313274ec1af1622100a5b43253746f26b2224f2 passed npm install, syntax checking, unit tests and unpacked packaging in [CI run 1](https://github.com/0xBokare/zero-brouser/actions/runs/49501946410). Phase 2 introduces additional unit tests and a real Electron local fixture harness; results must be checked on its own CI run. Run `npm run lint`, `npm test`, `xvfb-run -a npm run test:desktop`, `npm run build`, `npm run package:linux`. AppImage artifact is uploaded only after all required steps succeed. A reviewed lockfile is now committed; see Phase 2.1 notes.

See docs/ and SECURITY.md for limitations. MIT.

## Phase 2.1 status

[Verified green CI](https://github.com/0xBokare/zero-brouser/actions/runs/49518072925) on Electron 45.7.0: 12 unit tests, expanded desktop tests, production build, sandboxed packaged launch and Linux AppImage artifact. [Download experimental Linux x64 AppImage](https://github.com/0xBokare/zero-brouser/actions/runs/49518072925/artifacts/16867516648). See docs/installation.md for launch requirements and docs/testing.md for evidence. Native input delivery and click counts were corrected; field/checkbox state is verified and click results mean dispatch, not business success. Linux packaging requires squashfs-tools, never disables Chromium's sandbox and does not publish a release. The full npm audit reports 12 development/build-chain findings (11 moderate, 1 high); zero production npm findings do not imply Chromium security. See docs/dependency-audit.md and docs/threat-model.md. No stable release or comprehensive security audit is claimed.

## Phase 2.2 modern renderer candidate

The feature branch uses React 19.3.1, strict TypeScript 5.9.3, Vite 8.4.3, Tailwind 4.3.5, xterm.js 6.0.0 and Zod 4.6.7. Electron 45.7.0 and the native automation engine remain unchanged. The first React revision passed all required checks, including 17 unit tests, existing native integration and sandboxed AppImage packaging ([CI 49524740004](https://github.com/0xBokare/zero-brouser/actions/runs/49524740004)). The expanded suite and the final visual viewport restoration check passed on code revision f50cc7fe7aabd1894643dc4044192fbc123459db: [green CI](https://github.com/0xBokare/zero-brouser/actions/runs/49526785548), [Linux x64 AppImage](https://github.com/0xBokare/zero-brouser/actions/runs/49526785548/artifacts/16872635423), [genuine screenshots and audit evidence](https://github.com/0xBokare/zero-brouser/actions/runs/49526785548/artifacts/16869914910). The screenshot ZIP contains zero-dark.png, zero-light.png and zero-settings-light.png. The AppImage launch was verified in extracted mode with sandboxing; no stable release or merge is implied. See [migration log](docs/phase-2.2.md) and [draft PR #2](https://github.com/0xBokare/zero-brouser/pull/2). No stable release.

## Phase 3 development candidate

The advanced engine is under review on `phase-3/advanced-element-engine`, based on the green Phase 2.2 revision a048f52f29069f521be45622d7fa2f76393c. It adds bounded open-shadow discovery, explicit same-origin frame selection, shorter scoped references, declarative waits, opt-in DOM monitoring, native select/key actions, document scrolling, shared filtering and bounded per-tab datasets with JSON/CSV export. See [Phase 3 status](docs/phase-3.md), [element targeting](docs/element-targeting.md), [dynamic DOM](docs/dynamic-dom.md), [frame automation](docs/frame-automation.md), [data extraction](docs/data-extraction.md) and [export safety](docs/data-export.md). No shell, arbitrary scripting, extensions or stable release. Final branch validation is mandatory before merging.

## Phase 3 finalized and Phase 4 candidate

Phase 3 merged as d3eb3e1f800af2bd4ff5fd19fbb6e911657cda9e after [38 tests, real desktop recovery and sandboxed packaging](https://github.com/0xBokare/zero-brouser/actions/runs/49542911994). Phase 4 adds a versioned declarative workflow library, JSON editor, approval gateway, manual recorder and operations monitor. The [47-test build](https://github.com/0xBokare/zero-brouser/actions/runs/49545378710) verified real form replay, manual recording, conditions/row assertions and sandboxed AppImage launch. [AppImage](https://github.com/0xBokare/zero-brouser/actions/runs/49545378710/artifacts/16882666453) · [Genuine screenshots and audit diagnostics](https://github.com/0xBokare/zero-brouser/actions/runs/49545378710/artifacts/16881048454). See [Phase 4 status](docs/phase-4.md), [workflow format](docs/workflow-format.md) and [local examples](examples/workflows/README.md). Arbitrary JS and Monaco are deferred; no stable release.

## Phase 4.1 stabilization
Native workflow import/cancel and normal Electron teardown passed in [CI 49552608714](https://github.com/0xBokare/zero-brouser/actions/runs/49552608714). [CI 49553754569](https://github.com/0xBokare/zero-brouser/actions/runs/49553754569) passed 53 tests, native runtime parameter substitution/redaction, malformed/oversized imports, fresh-process persistence, script draft validation and pending-operation shutdown, all prior desktop checks and sandboxed packaging. The Scripts workspace now edits local drafts and checks syntax without execution. See [runtime ADR](docs/adr-0001-script-runtime.md), [parameter example](examples/workflows/parameter-form.json) and [non-executable script draft](examples/scripts/registration-draft.json). [Verified experimental AppImage](https://github.com/0xBokare/zero-brouser/actions/runs/49553754569/artifacts/16885038936) and [genuine screenshots](https://github.com/0xBokare/zero-brouser/actions/runs/49553754569/artifacts/16886930013). Latest follow-up CI is required before merge.

## Phase 5 — Network Inspector and Security
Opt-in per-tab CDP metadata capture, request filtering/timing/details, redacted Zero Network JSON export; passive security headers, cookie attributes, forms, storage counts, transport observations and reviewed JSON/Markdown/HTML reports. Controlled local input-validation checks require explicit one-use approval. Run `node demo/security-server.cjs` for the isolated loopback lab. [Phase 5 documentation](docs/phase-5.md) · [Network](docs/network-inspector.md) · [Security](docs/security-workspace.md). Full native integration CI [49589777115](https://github.com/0xBokare/zero-brouser/actions/runs/49589777115) passed 60 tests, local native checks and packaging; later head must be validated. Executable JavaScript remains disabled.

## Phase 6 — Zero Extensions (declarative SDK)
Local Extension Manager with six real bundled extensions: Table Exporter, Link Collector, Security Header Analyzer, Form Inspector, Network Summary and Page Auditor. Strict inline JSON manifests, native local install/update review, enable/disable/remove, one-use execution approval, shared executor and bounded results. Explicit native dataset exports only. [SDK](docs/extension-sdk.md) · [Create an extension](docs/extension-development.md) · [Security](docs/extension-security.md). Phase 5 Markdown correction passed both CI runs (62 tests); Phase 6 core and manager passed 66 tests plus existing native regressions. Check latest Phase 6 CI for expanded tests. JavaScript remains disabled.
