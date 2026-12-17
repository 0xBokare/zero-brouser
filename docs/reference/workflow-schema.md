# Workflow schema reference

The [actual strict schema](../../src/core/workflows.cjs) is authoritative. The existing [format reference](../workflow-format.md) documents every allowed action/field, exact semantic role/name targets, bounded conditional and row predicates, literal/valueFrom parameter rules. No arbitrary expressions, unknown fields or credential-bearing URLs. Maximum 64 KiB, 30 steps, 100 operations, 90 s. Preparation binds exact origin, plan and runtime parameter values; use the returned approval command only after review.

Examples: [workflow examples](../../examples/workflows/README.md). [Engine](../developer-guide/workflow-engine.md) · [User guide](../user-guide/workflows.md).
