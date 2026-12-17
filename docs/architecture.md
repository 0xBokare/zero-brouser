# Architecture

```mermaid
flowchart TD
UI --> Preload --> IPC --> Registry --> Executor --> Tabs --> CDP --> Chromium
Executor --> References
```

Command definitions and lifecycle live in core/commands.cjs; scoped reference storage in core/references.cjs; isolated-world inspection and native dispatch in core/elements.cjs. Main still owns tabs and IPC; further modularization pending. Renderer has no Node access. Plain JS retained to avoid unverified build migration.

## Phase 2.2 incremental architecture

- src/main.cjs: Electron lifecycle, WebContentsView/tab controller and existing command registration; CJS retained to preserve verified engine behavior.
- src/main/browser/viewport.cjs: window-clamped view geometry; src/main/ipc/contracts.cjs and handlers.cjs: Zod requests and trusted sender/frame registration; src/main/permissions/authorization.cjs: explicit scoped automation confirmation; src/main/sessions/security.cjs: session permission/download denial; src/main/settings/store.cjs: atomic local persistence.
- src/preload.cjs: fixed command, bounds, state, settings, library, registry and clipboard bridge; no raw IPC or CDP exposed.
- src/renderer/layouts, browser, inspector, terminal, settings, components and styles: strict TypeScript/React UI bundled by Vite into src/renderer-dist. Tailwind utilities and design tokens; xterm fit/search addons. The native viewport is aligned to the DOM placeholder by measured bounds and hidden for local settings/library workspaces.
- src/shared/contracts.ts: typed tab, result, command, settings, library, snapshot and bridge contracts with runtime response validation. src/shared/terminal.mjs: sanitization, completion and safe-history policy. Existing src/core modules remain the authoritative native engine.

Local renderer never loads a Vite dev server. Results carry operation, tab, document and scan generation identity; state revisions reject out-of-order updates. Full reference IDs remain non-reusable. Native browser actions, security boundaries and AppImage repack are not replaced. Main/preload/core CJS migration is deliberately incremental; strict typecheck currently covers renderer/shared TypeScript.

## Phase 3 additions
- src/core/discovery.cjs: fixed bounded traversal and explicit frame catalog/selection with loader identity.
- src/core/elements.cjs: CDP accessibility metadata and native input, composed hit testing, frame geometry, verification and scroll. src/core/references.cjs: process-prefix monotonic aliases plus full tab/document/generation/frame identity.
- src/core/monitor.cjs: isolated-world bounded MutationObserver with debounce and context-checked binding; src/core/waiting.cjs: declarative condition checks and cancellation.
- src/core/extraction.cjs and datasets.cjs: bounded fixed extraction, per-tab in-memory transform and serialization; privileged main owns native save dialogs and filesystem writes.
- src/shared/element-filter.mjs: shared filtering, used by trusted command code and React inspector; TypeScript schemas validate frame, watch, snapshot and element results. React maintains identity-checked inspector state and an opt-in auto-refresh effect.
- xterm keeps untrusted output sanitized and uses registry-backed command/reference/frame/key completion. Main and native core remain CommonJS; no arbitrary execution interfaces.

## Phase 4 declarative path

Workflow editor / terminal → restricted sender-validated IPC → strict schema and saved-definition digest → explicit approval → workflow gateway → shared Executor.invoke and command registry → existing native Chromium engine. Recorder uses isolated-world event bindings with metadata-only capture and main-process screening. Operations state is published per tab. Library persists in a fixed local JSON file; scripts workspace is informational only.

## Phase 5
Existing sender-validated zero:command IPC → registry and executor → scoped network/security capability handlers → per-tab CDP Capture and passive inspection. Fixed isolated-world DOM inspection, minimized Electron cookie metadata, bounded memory-only findings, native destination dialogs. No new privileged bridge, raw CDP, network replay or script evaluation. Capture stops on detach/crash; target disposal drops capture and findings.

## Phase 6
Extension Manager and terminal use existing zero:command sender-validated IPC. Strict manifest and reviewed local store in main; extension execution compiles fixed operation vocabulary to the shared workflow interpreter using trusted host adapter. Shared executor owns the lock and signal; registered page/data/network/security handlers retain their boundaries. Results and progress reuse Operations; native exports remain explicit. No new privileged bridge or code runtime.

## Phase 7.2 dataset lifecycle
Registry Executor job → shared guarded dataset operations → per-tab committed dataset or one lazy job stage. Dataset UUID/revision and explicitly constructed producer context replace content-equality authorization. Workflow/extension finalization commits only after interpreter scope checks. Native export captures identity and validates it and reviewed extension permission before/after destination selection. Datasets uses read-only committed preview; no new IPC bridge. See dataset-ownership.md.

### Onboarding and performance
The local Help renderer consumes the existing trusted registry and inserts commands into the active xterm, never executes arbitrary OS commands. The main-owned demo binds an ephemeral 127.0.0.1 port only on explicit `demo open`, serves fixed synthetic HTML with restrictive CSP, rejects other paths/methods, and closes on app quit. No new privileged IPC channel. Native benchmarking uses an isolated synthetic fixture and fresh/reused temporary profiles, never real websites. See [performance benchmark](performance-benchmark.md).

## Phase 8 native composition

The trusted main BrowserWindow renders browser chrome. Its active page is a distinct WebContentsView with existing sandbox, navigation and permission policy. A ResizeObserver measures the viewport; the validated main bounds handler clamps the native surface to the window. Main layout controller owns native floating child BrowserWindows, schema-validated preferences, restoration and teardown; CSS handles docked sizing only. Child WebContents and main frame are exact-match trusted senders for their roles; expected document required for command dispatch; minimized children cannot dispatch commands. Children cannot set page bounds or reset global layout. IPC payloads use existing contracts plus bounded layout actions. No page receives a privileged preload. Tool UI is recreated on moving modes; only safe same-document history transfers. This is deliberately not an unrestricted child browser or arbitrary webview.

## Phase 11 adaptive workspace
The layout controller validates primary workspace/terminal edges and up to four auxiliary tab groups with unique membership, center selection, independent edge splits, native overlay/detach modes and versioned custom metadata. The shell measures the real browser placeholder for native bounds IPC. Embedded tools are sibling WebContentsViews above the guest; native detach uses BrowserWindow. The controller owns bounds, z-order, lifetime and per-group trusted sender roles. Main-only tools remain in the main renderer. The terminal uses a bounded same-document snapshot, sequence-numbered memory result journal and one-time sender-checked snapshot broker for explicit and layout-driven moves. Existing context, authorization, cancellation and private-session rules are preserved. No dependency or unrestricted IPC is added. See [workspace layout](workspace-layout.md).

## Phase 12 local development boundary
The trusted main process owns project root descriptors and Linux PTY sessions. A view can be hidden or moved without recreating the OS process. The local IPC service validates exact registered main frame and file origin; terminal calls require the current visible owner, input and mutations require focus, native project dialogs revalidate the original owner. CodeMirror is lazy-loaded. Browser guests remain sandboxed without the local preload. See [ADR 0002](adr-0002-native-terminal-trust-boundary.md), [local terminal](native-terminal.md) and [project workspace](project-workspace.md). The isolated browser script ADR remains unchanged.

## Phase 12.1 local development

The existing local IPC manager owns PTY sessions and group metadata (stable IDs and per-group selected sessions). Only the registered visible primary terminal owner can read/resize the selected visible session in each group; focused input still requires the globally selected session. Split/move/resize/maximize changes metadata, not process identity. Center uses the existing layout bounds path to hide the native guest. Search and directory watching are scoped to the current root identity and bounded; per-file CodeMirror state lives in renderer memory. No local browser protocol, SDK bridge or arbitrary remote evaluation is introduced. See [native terminal](native-terminal.md), [file explorer](file-explorer.md) and [acceptance](phase12-acceptance.md).

## Phase 12.2 host shell boundary

System Terminal forwards bounded focused input bytes through the existing CPython PTY helper and OS execve; it never calls the browser command allowlist. System binaries resolve through the user's host shell and filtered host environment. Explicit view/profile preferences are stored separately from process/session state. Application-managed custom interpreter execution validates a lexical absolute path, resolved target identity, script revision and project cwd after native consent. The helper remains isolated Python, ordinary account execution, no privileged daemon. Cleanup records observed process identity/ancestry and reports unconfirmed results on surviving children or unexpected helper loss. Native terminal state and password input are not written to disk. No browser protocol, raw CDP or SDK credentials are introduced.

## Phase 13 local protocol

Main-process Unix socket, strict schemas, per-connection capability authorization, existing executor and native review. See [ADR 0003](adr-0003-automation-protocol.md).

## Phase 13.1

Authority is revalidated on guarded native dispatch, including expiry and socket identity. Public result/event schemas are shared by runtime validation and deterministic export. Track active/draining operations and preserve executor ownership. [Method matrix](../protocol/method-matrix.md).
