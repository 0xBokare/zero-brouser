# IPC architecture

Trusted local renderer invokes fixed methods on window.zero, exposed by [preload](../../src/preload.cjs) through Electron contextBridge. No raw ipcRenderer, arbitrary channel names, shell, CDP or filesystem bridge. [Main handlers](../../src/main/ipc/handlers.cjs) match exact registered WebContents/main frame and role; Zod schemas enforce input shape and context. [Shared contracts](../../src/shared/contracts.ts) validate renderer responses.

Main-only channels govern browser/settings/library, floating tool roles have constrained layout and document-bound commands. Script/workflow library IPC uses distinct schema and visibility checks. Clipboard requires native window and renderer focus; paste rechecks trust, active tab/document and focus after reading. State subscriptions carry scoped updates; [request-scope hook](../../src/renderer/components/useRequestScope.ts) prevents stale UI results. Unauthorized frames reject without side effects; invalid bounds are ignored; command errors return structured results. Never accept a caller-supplied ID as authority.

See [26-channel inventory](../privileged-ipc-inventory.md), [IPC tests](../../tests/ipc.test.cjs), [threat model](../security/threat-model.md).
