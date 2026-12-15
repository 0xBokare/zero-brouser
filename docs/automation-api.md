# Shared automation API v1

Phase 4 implements a versioned declarative API. JSON is validated and compiled into the same command registry used by the terminal. The privileged gateway invokes existing native Chromium operations via Executor.invoke while retaining the parent workflow lock. There is no public executable zero.* JavaScript API yet.

See [workflow-format](workflow-format.md) for the complete action schema and [workflow-engine](workflow-engine.md) for lifecycle. Each operation checks capability, tab/document/origin identity and cancellation. Fresh semantic scans precede mutations. A dispatched click is not a successful business transaction; use explicit assertions.
