# Workflow engine

[Workflow schema and interpreter](../../src/core/workflows.cjs) validate strict JSON (64 KiB, 1–30 steps, at most 100 registered operations, 90-second deadline). [Store](../../src/main/settings/workflow-store.cjs) maintains saved definitions; [workflow library IPC](../../src/main/ipc/workflow-library.cjs) validates native import/export and scoped edits. [Gateway](../../src/main/permissions/workflow-gateway.cjs) binds exact origin/tab/document, current plan and parameters to one-use 60-second approval; ephemeral HMAC commitment avoids exposing guessable value hashes. Executor invocation preserves capabilities and per-tab operation lock; native mutation approvals remain independent.

Bounded conditions and row checks are data definitions, not arbitrary loops or expressions. Unexpected navigation, stale scope, cancellation, busy or invalid definition fail closed. Dataset operations stage results until guarded finalization. [Recorder](../../src/core/recorder.cjs) captures opt-in manual metadata, omitting typed values; placeholders require editing. No automatic submission or background scheduler.

[Workflow schema](../reference/workflow-schema.md) · [Usage](../user-guide/workflows.md) · [Detailed historical engine notes](../workflow-engine.md).
