# Application architecture

0xOwl uses an Electron main process to own browser targets and privileged operations. Trusted local React chrome is separate from untrusted guest WebContentsView content. The same command registry and bounded executor back terminal and application features; workflow and extension adapters may invoke only registered allowed operations.

## Components and boundaries

| Component | Inputs → outputs | Implementation / failure |
|---|---|---|
| Bootstrap and profile | Environment/CLI → legacy paths, profile lock | [main.cjs](../../src/main.cjs); refuse sandbox-disabled flags and second instance |
| Trusted chrome | Local UI state → bounded IPC requests | [renderer](../../src/renderer/layouts/App.tsx), [preload](../../src/preload.cjs); no Node or raw IPC |
| IPC | Registered sender/frame and input → validated action/result | [handlers](../../src/main/ipc/handlers.cjs), [contracts](../../src/main/ipc/contracts.cjs); reject untrusted or stale requests |
| Browser controller | Tab IDs, URLs, bounds → native guest views | [main](../../src/main.cjs), [viewport](../../src/main/browser/viewport.cjs); enforce active target, no arbitrary schemes |
| Registry and executor | Command line, capabilities, target → result envelope | [commands](../../src/core/commands.cjs); per-tab locks, bounded cancellation and error mapping |
| Element engine | Active doc/frame, target → bounded snapshot/native action | [elements](../../src/core/elements.cjs), [references](../../src/core/references.cjs), [discovery](../../src/core/discovery.cjs); reject stale/ambiguous |
| Automation authorization | Reviewed operation/scope → ephemeral authority | [authorization](../../src/main/permissions/authorization.cjs); default deny, revalidate |
| Workflows and extensions | Strict saved JSON, parameters, review → approved registered operations | [workflows](../../src/core/workflows.cjs), [gateway](../../src/main/permissions/workflow-gateway.cjs), [manager](../../src/main/extensions/manager.cjs); no arbitrary code |
| Data, network, security | Bounded page/native observations → in-memory records | [datasets](../../src/core/datasets.cjs), [capture](../../src/core/network/capture.cjs), [analysis](../../src/core/security/analysis.cjs); redact, cap, reject unavailable scope |
| Local profile | Validated settings/library/definitions → persisted files | [settings store](../../src/main/settings/store.cjs), [workflow store](../../src/main/settings/workflow-store.cjs); local plaintext, atomic writes/fallback |
| Native file and device policy | Scoped user action → native dialog/staging or denial | [downloads](../../src/main/browser/downloads.cjs), [printing](../../src/main/browser/printing.cjs), [sessions](../../src/main/sessions/security.cjs) |

## Lifecycle

1. Reject sandbox disabling flags, enable sandboxing, resolve legacy userData/sessionData paths, obtain profile single-instance lock.
2. On Electron ready initialize stores, permission and execution services, trusted BrowserWindow and local renderer. Install fixed preload, deny untrusted navigation/redirects and popups.
3. Register sender/frame-checked IPC. After local load, consume eligible saved root URLs or create a fresh tab; restore tool layout.
4. Each normal tab uses persist:zero; each private tab uses its own nonpersistent partition. Guest has no privileged preload. Active view is attached and clamped to measured viewport.
5. Navigation clears old reference/document-scoped data, revokes decisions/challenges, aborts inappropriate pending operations, invalidates watch and frame context.
6. Command requests parse registered names and arguments, check capabilities, lock the target and run fixed native/CDP operations. For interaction, inspect identity/geometry and review native approval; revalidate before dispatch.
7. Return scoped operation ID, tab/document/generation, bounded result or error. The typed UI rejects stale responses; persisted state stays in main.
8. Close: drain downloads/private purges and targets, dispose native tools, save eligible root-only session snapshot only after clean teardown, then exit. Failed disposal is not reported as successful.

See [15 lifecycle and boundary diagrams](diagrams.md), [source code map](source-code-map.md), [IPC inventory](../privileged-ipc-inventory.md), [threat model](../security/threat-model.md) and [testing](testing.md). Historical design: [original architecture record](../architecture.md).
