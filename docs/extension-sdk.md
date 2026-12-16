# Zero Extensions SDK v1

Extensions are JSON data, not executable code. The SDK is a fixed operation vocabulary compiled into the existing workflow interpreter and registry. Each invocation goes through the shared Executor with an explicit capability allowlist, cancellation signal, active tab/document/origin checks and existing CDP/DOM/data/security handlers.

| Action | Required capability | Result |
| --- | --- | --- |
| pageInfo | page.read | Redacted URL and title |
| scan | page.read | Bounded element snapshot |
| extractTable / extractLinks | data.read | Shared bounded dataset summary |
| preview | data.read | First 20 rows |
| deduplicate | data.read | Dataset summary |
| filter | data.read | Literal column/value filter, summary |
| sort | data.read | Column/direction sort, summary |
| networkSummary | network.read | Retained same-origin request statistics, known metric counts |
| headers / forms / cookies / storage / transport | security.read | Existing passive observation results |

No arbitrary command strings, executable code, navigation, input dispatch, network capture initiation or active security testing. Dataset operations require extraction earlier in the same definition. Exports are separate explicit user actions, never embedded steps. Use extension preview <id> [offset] [limit], extension filter <id> <column> <value>, extension sort <id> <column> asc|desc and extension export <id> csv|json. The export capability is checked against the installed definition and the latest successful dataset identity and revision. Security findings can be reviewed/exported by the existing Security workspace independently; Page Auditor returns a structured combined observation, not a comprehensive audit.

Execution returns {status, outputs:[{operation,data}]}; status uses the shared Operations monitor with executionType extension, name/version, origin, tab, operation count, elapsed time, redacted step events and error code. A result is a snapshot, not an assertion of exploitability. Maximum 12 steps, 30 seconds executor deadline, 100ms inter-operation spacing, 512 KiB retained result; cancellation drains native locks. See extension-permissions.md and extension-development.md.

## Phase 7.2
Extraction creates job-local extension-owned data; successful finalization publishes the dataset and binds the result to UUID/revision, producer, package ID/version/digest, execution operation, tab/document/origin. Authorization does not depend on content equality. Extension filter/sort retain ownership and update revision; other producers invalidate the reference. Exports revalidate the same reviewed result after the native save dialog.
