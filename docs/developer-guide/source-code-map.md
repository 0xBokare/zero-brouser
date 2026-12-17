# Source-code map

85 important first-party files grouped by responsibility. Each row describes its input/output, collaborators and relevant test surface. The linked source is authoritative. Tests named by surface indicate relevant coverage, not exhaustive per-file assertions. Generated files, installed dependencies, repetitive bundled definitions and legacy renderer files are not part of the primary guide. The current entrypoint is main.cjs and the Vite renderer; old src/ui.js and src/index.html remain compatibility/history artifacts, not the current primary UI. See [architecture](architecture.md) and [testing](testing.md).

## Bootstrap and local renderer

| File | Why it exists | Inputs → outputs | Callers/dependencies and tests |
|---|---|---|---|
| [src/main.cjs](../../src/main.cjs) | Lifecycle, guest tabs, registration, scope invalidation and shutdown | Electron events, commands → native views/state | main imports services; native suites |
| [src/preload.cjs](../../src/preload.cjs) | Fixed contextBridge API | UI calls → IPC; subscriptions → UI | renderer/main handlers; IPC/desktop |
| [src/core.cjs](../../src/core.cjs) | Command parsing and safe URL normalization | raw input → tokens/validated URL | registry/main; unit tests |
| [src/renderer/main.tsx](../../src/renderer/main.tsx) | Mount typed React application | local HTML → rendered app | App; desktop |
| [src/renderer/layouts/App.tsx](../../src/renderer/layouts/App.tsx) | Compose chrome, tools, state and request contexts | scoped state and events → view/IPC | shared contracts and panels; desktop/phase8 |
| [src/renderer/browser/BrowserBar.tsx](../../src/renderer/browser/BrowserBar.tsx) | Navigation/tab controls, find/site info | state and gestures → scoped callbacks | App and IPC; native/AX |
| [src/renderer/browser/DownloadPanel.tsx](../../src/renderer/browser/DownloadPanel.tsx) | Native transfer list and progress UI | download rows → controls | BrowserBar/IPC; native |
| [src/renderer/browser/LibraryPanel.tsx](../../src/renderer/browser/LibraryPanel.tsx) | History/bookmark UI | library → native commands | App/settings; desktop |
| [src/renderer/terminal/TerminalPanel.tsx](../../src/renderer/terminal/TerminalPanel.tsx) | xterm input/output, completion and focus | command metadata and text → bounded requests | shared terminal/IPC; phase8 |
| [src/renderer/inspector/Inspector.tsx](../../src/renderer/inspector/Inspector.tsx) | Snapshot/frame/DOM display | scoped metadata → reviewed commands | elements/shared filters; desktop |
| [src/renderer/components/useRequestScope.ts](../../src/renderer/components/useRequestScope.ts) | Reject stale async UI requests | context/revision → guard | shared request scope; UI regression |
| [src/renderer/styles/theme.css](../../src/renderer/styles/theme.css) | Theme and layout/focus/reduced motion | UI state → CSS presentation | App/panels; AX/layout |
| [src/shared/contracts.ts](../../src/shared/contracts.ts) | Typed runtime response schemas | IPC data → validated state | renderer; typecheck |
| [src/shared/terminal.mjs](../../src/shared/terminal.mjs) | Safe history, masking, completion/sanitization | input/result → terminal-safe presentation | terminal/handlers; units |
| [src/shared/element-filter.mjs](../../src/shared/element-filter.mjs) | Shared bounded filtering | snapshot/query → rows | inspector/main; units |
| [src/shared/request-scope.mjs](../../src/shared/request-scope.mjs) | Request identity helpers | context → validity | renderer hook; unit tests |

## Browser and privilege boundaries

| File | Why it exists | Inputs → outputs | Callers/dependencies and tests |
|---|---|---|---|
| [src/main/ipc/contracts.cjs](../../src/main/ipc/contracts.cjs) | Zod schemas and exact document compare | renderer args → parsed or rejected | handlers/settings; IPC unit |
| [src/main/ipc/handlers.cjs](../../src/main/ipc/handlers.cjs) | 26-channel surface roles and scope | trusted event → privileged action/result | main/preload; IPC/desktop |
| [src/main/browser/layout.cjs](../../src/main/browser/layout.cjs) | Dock/float native window lifecycle | validated modes and geometry → windows/prefs | main; phase8 |
| [src/main/browser/viewport.cjs](../../src/main/browser/viewport.cjs) | Clamp guest bounds | DOM geometry/window size → rect | main; IPC unit |
| [src/main/browser/editing.cjs](../../src/main/browser/editing.cjs) | Native editing and shortcuts | focus/menu event → native edit | main/layout; phase8 |
| [src/main/browser/browser-menu.cjs](../../src/main/browser/browser-menu.cjs) | Native browser menu | bounded coordinates → reviewed menu callback | handlers; phase8 |
| [src/main/browser/find.cjs](../../src/main/browser/find.cjs) | Document-scoped search | query/direction → match count | handlers; native |
| [src/main/browser/favicon.cjs](../../src/main/browser/favicon.cjs) | Bounded icon retrieval | page metadata → icon data | main; native browser |
| [src/main/browser/site-permissions.cjs](../../src/main/browser/site-permissions.cjs) | Notification-only ephemeral record | origin/doc/gesture → allow/deny | session policy; permission tests |
| [src/main/sessions/security.cjs](../../src/main/sessions/security.cjs) | Install session default-deny hooks | session/policy → permission/download handlers | main; session security unit |
| [src/main/browser/downloads.cjs](../../src/main/browser/downloads.cjs) | Reviewed native transfer staging | DownloadItem/destination → row/file | session/main; browser-native |
| [src/main/browser/printing.cjs](../../src/main/browser/printing.cjs) | Reviewed print/PDF output | active doc and native dialog → result/file | main; printing/native |
| [src/main/browser/session-restore.cjs](../../src/main/browser/session-restore.cjs) | Optional bounded root-only snapshot | normal roots/clean shutdown → restore state | main; session probe |
| [src/main/browser/shutdown.cjs](../../src/main/browser/shutdown.cjs) | Drain/dispose targets | tabs/executor → confirmed teardown | main; native/soak |
| [src/main/settings/store.cjs](../../src/main/settings/store.cjs) | Atomic bounded local settings/history/bookmarks | validated data → files | main/IPC; profile regression |
| [src/main/safe-export.cjs](../../src/main/safe-export.cjs) | Reviewed atomic file export | native selected path and payload → file | dataset/network/security; export tests |
| [src/main/onboarding-demo.cjs](../../src/main/onboarding-demo.cjs) | Fixed synthetic loopback practice server | explicit demo request → local page | main; desktop |

## Command engine, data and automation

| File | Why it exists | Inputs → outputs | Callers/dependencies and tests |
|---|---|---|---|
| [src/core/commands.cjs](../../src/core/commands.cjs) | Registry, executor, cancellation/locks | command/capabilities → result | main/gateways; units/soak |
| [src/core/references.cjs](../../src/core/references.cjs) | Opaque reference identity | scan/frame/doc metadata → alias/resolve | elements; units |
| [src/core/elements.cjs](../../src/core/elements.cjs) | Fixed inspection/native input | target/value/signal → observations/actions | discovery/authorization; desktop |
| [src/core/discovery.cjs](../../src/core/discovery.cjs) | Bounded supported frame/shadow traversal | guest context → catalog | elements/main; tests |
| [src/core/dom-tree.cjs](../../src/core/dom-tree.cjs) | Tag-only DOM structure | selected frame/limit → nodes | main/inspector; desktop |
| [src/core/monitor.cjs](../../src/core/monitor.cjs) | Bounded isolated-world watch | mutation dirty signal → invalidation | main/elements; tests |
| [src/core/waiting.cjs](../../src/core/waiting.cjs) | Fixed declarative wait checks | condition/target/deadline → result | registry; tests |
| [src/core/recovery.cjs](../../src/core/recovery.cjs) | Reviewed target disposal | confirmation and target → destruction/recovery | main/executor; tests |
| [src/main/permissions/authorization.cjs](../../src/main/permissions/authorization.cjs) | Native interaction approval | exact scope → ephemeral grant | elements/main; tests |
| [src/core/extraction.cjs](../../src/core/extraction.cjs) | Bounded extraction expressions | kind and page → minimized values | main/data; unit/native |
| [src/core/datasets.cjs](../../src/core/datasets.cjs) | Dataset identity, bounded transforms/staging | values/producer → committed dataset | main/workflow/extension; units |
| [src/main/dataset-operations.cjs](../../src/main/dataset-operations.cjs) | Guard capture/transform commit | executor context → staged or committed data | main; ownership tests |
| [src/main/dataset-export.cjs](../../src/main/dataset-export.cjs) | Scope-reviewed native export | dataset identity/format → file result | safe-export; export regression |
| [src/renderer/datasets/DatasetPanel.tsx](../../src/renderer/datasets/DatasetPanel.tsx) | Owned preview and controls | committed dataset → scoped commands | App; desktop |

## Declarative workflows and script drafts

| File | Why it exists | Inputs → outputs | Callers/dependencies and tests |
|---|---|---|---|
| [src/core/workflows.cjs](../../src/core/workflows.cjs) | Strict schema, plan, interpreter, commitment | definition/parameters/token → bounded operations | gateway/executor; units/native |
| [src/main/permissions/workflow-gateway.cjs](../../src/main/permissions/workflow-gateway.cjs) | Exact scope and approved run | plan and tab → guarded execution | workflows/datasets; tests |
| [src/main/settings/workflow-store.cjs](../../src/main/settings/workflow-store.cjs) | Persist bounded workflow definitions | validated JSON → local library | IPC/gateway; tests |
| [src/main/ipc/workflow-library.cjs](../../src/main/ipc/workflow-library.cjs) | Native import/export and editor IPC | trusted frame/context → reviewed store action | main; native |
| [src/core/recorder.cjs](../../src/core/recorder.cjs) | Opt-in metadata-only recorder | manual events → draft steps | main; desktop |
| [src/core/script-drafts.cjs](../../src/core/script-drafts.cjs) | Compile-only draft validation | draft text → syntax diagnostics | script store; tests |
| [src/core/script-api-contract.cjs](../../src/core/script-api-contract.cjs) | Future restricted host API contract | schema/metadata → contract; no runtime | drafts; tests |
| [src/main/settings/script-store.cjs](../../src/main/settings/script-store.cjs) | Local script draft storage | validated draft → library | IPC; tests |
| [src/main/ipc/script-library.cjs](../../src/main/ipc/script-library.cjs) | Scoped draft import/export/edit | trusted context → local operations | main; native |
| [src/renderer/workflows/WorkflowPanel.tsx](../../src/renderer/workflows/WorkflowPanel.tsx) | Editor and reviewed workflow controls | definitions/parameters → IPC | gateway/library; desktop |
| [src/renderer/workflows/ApprovalPanel.tsx](../../src/renderer/workflows/ApprovalPanel.tsx) | Render plan approval | plan metadata → explicit confirmation | App; tests |
| [src/renderer/workflows/OperationsPanel.tsx](../../src/renderer/workflows/OperationsPanel.tsx) | Progress and cancellation view | scoped operation state → controls | App; desktop |
| [src/renderer/scripts/ScriptPanel.tsx](../../src/renderer/scripts/ScriptPanel.tsx) | Draft editor, runtime disabled | local draft → validate/save | library; phase8 |

## Network, security and extensions

| File | Why it exists | Inputs → outputs | Callers/dependencies and tests |
|---|---|---|---|
| [src/core/network/capture.cjs](../../src/core/network/capture.cjs) | Bounded redacted CDP capture | network events → records/export | main/security; tests |
| [src/core/security/analysis.cjs](../../src/core/security/analysis.cjs) | Passive observations and reports | bounded metadata → findings | capture/elements; tests |
| [src/core/security/local-test.cjs](../../src/core/security/local-test.cjs) | Approved inert local lab checks | one-use scope → fixed markers | executor; desktop |
| [src/core/extensions/manifest.cjs](../../src/core/extensions/manifest.cjs) | Strict declarative package schema | JSON → validated manifest/plan/digest | manager/store; units |
| [src/core/extensions/catalog.cjs](../../src/core/extensions/catalog.cjs) | Bundled package lookup | reserved ID → package | manager; units |
| [src/core/extensions/execution.cjs](../../src/core/extensions/execution.cjs) | Scoped passive interpretation | reviewed token/capabilities → owned result | executor/dataset; tests |
| [src/main/extensions/store.cjs](../../src/main/extensions/store.cjs) | Install/migrate/quarantine packages | reviewed manifest → bounded local store | manager; migration tests |
| [src/main/extensions/manager.cjs](../../src/main/extensions/manager.cjs) | Register extension lifecycle commands | IDs/token/data → reviewed actions | manifest/store/executor; native |
| [src/renderer/network/NetworkPanel.tsx](../../src/renderer/network/NetworkPanel.tsx) | Capture/filter metadata UI | rows and scope → commands | App; desktop |
| [src/renderer/security/SecurityPanel.tsx](../../src/renderer/security/SecurityPanel.tsx) | Passive findings UI | observations → review/delete/export | App; desktop |
| [src/renderer/extensions/ExtensionPanel.tsx](../../src/renderer/extensions/ExtensionPanel.tsx) | Local install/run/preview UI | catalog/review metadata → commands | manager; desktop |
| [src/renderer/settings/SettingsPanel.tsx](../../src/renderer/settings/SettingsPanel.tsx) | Settings/permission/retention controls | validated settings → IPC | store/handlers; native |
| [src/renderer/help/HelpPanel.tsx](../../src/renderer/help/HelpPanel.tsx) | Search registry and insert command | command metadata → terminal prefill | App; native |

## Build and qualification

| File | Why it exists | Inputs → outputs | Callers/dependencies and tests |
|---|---|---|---|
| [package.json](../../package.json) | Scripts and exact dependency versions | npm commands → builds/tests | lockfile/CI |
| [scripts/package-linux.cjs](../../scripts/package-linux.cjs) | Pinned runtime packaging and notice copying | built renderer/pinned binaries → AppImage/dir | CI; package verification |
| [scripts/linux-build-inputs.json](../../scripts/linux-build-inputs.json) | Pinned upstream runtime input identities | version/checksum → verified input | package script |
| [scripts/native-inventory.cjs](../../scripts/native-inventory.cjs) | Read-only ELF/payload hashing | AppImage → inventory | release inventory; retrieval |
| [scripts/release-inventory.cjs](../../scripts/release-inventory.cjs) | Manifest/SPDX/checksum and retrieval | candidate → verification records | CI |
| [.github/workflows/ci.yml](../../.github/workflows/ci.yml) | Exact-source build/native/retrieval pipeline | commit → jobs/artifacts | all main gates |
| [.github/workflows/browser-extended.yml](../../.github/workflows/browser-extended.yml) | Extended fixture and public informational probes | revision → diagnostics | media/PDF/AX |
| [.github/workflows/phase102-targeted.yml](../../.github/workflows/phase102-targeted.yml) | Targeted virtual printer/inventory | revision → evidence | printer/retrieve |
| [.github/workflows/stability.yml](../../.github/workflows/stability.yml) | Bounded lifecycle workload | revision → measured samples | 300-cycle soak |
| [tests/desktop.cjs](../../tests/desktop.cjs) | Broad controlled native integration | local fixtures → test assertions | Electron |
| [tests/phase8-desktop.cjs](../../tests/phase8-desktop.cjs) | Window/clipboard/layout regression | native inputs → assertions/screenshots | Electron/X11 |
| [tests/browser-native.cjs](../../tests/browser-native.cjs) | Essential browser qualification | synthetic fixture → file/device/print results | Electron/CUPS |
