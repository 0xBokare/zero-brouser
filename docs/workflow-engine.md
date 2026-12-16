# Workflow engine

Prepare validates and compiles the saved definition, shows origin, actions, capabilities, count and deadline. Approval is one-use and expires after 60 seconds, bound to workflow digest/tab/document. Run consumes approval then executes the plan under the existing per-tab executor lock. Child operations use the same command handlers; semantic resolution rejects ambiguous/incomplete matches. Deadline 90 seconds, max 100 operations, at least 100 ms between dispatched registry operations. Cancellation and navigation checks occur around every operation. No retries or rollback of dispatched actions.

Operations monitor reports tab, origin, workflow name, operation ID, elapsed time, completed/total steps, current step, operation count, state and bounded action/status events. Values, extracted records and raw errors are omitted. Local library is fixed-path, atomically rewritten, up to 50 definitions / 2 MB; invalid files fail closed. Import/export uses native file selection and validates JSON; imports never execute. Storage is not encrypted. Avoid secrets.

## Phase 4.1
Parameter values bind only during preparation, never written to workflow store. The bound definition is transient and approval remains tied to the saved definition digest. The preview lists destinations, semantic targets, branch paths, actions and capabilities with redacted values. Review the saved definition and supplied values before approval. Native import validates the selected regular file with bounded UTF-8 reads, rejects invalid/oversized files and never executes. Workflow editor validates schema and offers runtime-value fields and conversion of recorder placeholders.

## Phase 7.2
Nested extraction and transformations inherit the approved workflow ID and executor operation ID. A single bounded job-local stage is committed only at interpreter finalization after scope checks; cancellation/failure discards it. Navigation clears data from the prior document. Assertions read the current workflow stage where present. Operation status reports the actual executor ID; no raw dataset content or parameters appear in progress logs.
