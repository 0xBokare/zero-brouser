# Phase 15 engineering readiness

[Current boundary](sdk-roadmap.md) and [event scope](automation-events.md) remain authoritative. A successful Phase 14 engineering decision permits planning and isolated feature development after maintainer review. It does not authorize publication. Track naming and legal review separately before integration or distribution.

| Area | Reuse | Proposed work only |
|---|---|---|
| Reviewed automation | Pairing, explicit capabilities, per-action review, cancellation and active document guard | Review plans and display their scope before running |
| Programmable workflows | Recorder, stored steps, workflow execution and permission gateway | Typed variables, conditions, bounded loops and total execution budgets |
| Element resolution | Authorized scans, names, roles and document-bound references | Composable locators and explicit ambiguity handling |
| Waiting | Bounded waits for text, visibility, existence and enabled state | Composed conditions and shared deadlines |
| Debugging and monitoring | Scoped events, operation IDs, status and activity history | Redacted step traces, breakpoints and progress reporting |
| Pause and resume | Cancellation and session invalidation | Safe checkpoints with renewed authority and no replay of uncertain actions |
| Python and JavaScript | Installed clients, typed Node declarations, local examples and System Terminal | Reviewed higher-level workflow bindings after contract review |

Keep all future work behind the same security model. A new document requires new authorization. No raw debugging, arbitrary page evaluation or automatic shell credentials. No Phase 15 behavior is introduced here.
