# Declarative workflows

A workflow is strict bounded JSON, not executable code. In Workflows, create a definition with exact origin, semantic targets and allowed steps. Use actual local demo origin; the port is assigned at runtime.

```json
{"version":1,"name":"Inspect demo table","origin":"http://127.0.0.1:8000","steps":[{"action":"extract","kind":"table"}]}
```

Replace the example origin with the actual origin. Save and validate in the editor. `workflow list` provides ID; `workflow validate <id>` returns a plan summary. Prepare with optional quoted parameter JSON, review the exact plan, then use the returned one-use run command. Private/hidden/selected-frame contexts and unsupported operations are denied. Approval expiry and independent mutation review remain. No automatic retry or background scheduling. Recorder is opt-in metadata-only; typed values are omitted and unresolved placeholders must be edited before preparation.

[Schema](../reference/workflow-schema.md) · [Engine](../workflow-engine.md) · [Recorder](../action-recorder.md).
