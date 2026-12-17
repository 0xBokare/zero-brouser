# Scripting status

**Executable JavaScript is deferred.** Scripts workspace stores and edits local drafts; syntax validation is compile-only, never evaluated. Registry includes script list, validate, status and stop for draft/status behavior. script prepare and script run explicitly reject with UNAVAILABLE. Private library access is denied. No exposed Node vm, arbitrary CDP/JS bridge or executable extension runtime.

Source: [draft validation](../../src/core/script-drafts.cjs), [future contract](../../src/core/script-api-contract.cjs), [store](../../src/main/settings/script-store.cjs), [library IPC](../../src/main/ipc/script-library.cjs). [Isolation ADR](../adr-0001-script-runtime.md) · [Editor](../script-editor.md).
