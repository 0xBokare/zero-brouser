# Dataset ownership and lifecycle (Phase 7.2)

## Trust boundary

The trusted command executor generates a process-unique operation ID and retains it on its active job. Manual handlers attach the tab, document, and actual HTTP(S) origin. The workflow gateway adds the approved saved workflow ID; extension execution adds the installed package ID, version, and approved canonical manifest SHA-256 digest. Nested operations reuse this trusted job. Renderer command arguments and page extraction data cannot set ownership.

Each new extraction has a UUID datasetId, monotonically increasing per-tab revision, producer (manual/workflow/extension), producerId, operationId, tabId, documentId, origin, createdAt, and modifiedAt. Extension datasets also have extensionVersion and manifestDigest. The metadata record is explicitly constructed and frozen. The digest identifies a package definition, not dataset ownership or publisher identity. Identical CSV/JSON content is never authorization.

## Lifecycle and isolation

- Manual collection: capture the current document and origin, await fixed isolated-world extraction, check signal and scope again, validate/bound rows, publish synchronously. A failed collection leaves prior data unchanged if the document has not changed.
- Workflow/extension: the active job lazily stages a dataset fork. Shared registered commands read and transform the staged dataset inside that operation. The committed dataset remains separate; observation-only dataset view never reads staged data. Successful interpreter finalization checks scope and commits before completed status. Failure/cancellation discards the stage. Navigation discards both old committed data and the stage; it never restores data from an older document.
- Manual/workflow transformations create a derivative owned by that operation; authorized extension filter/sort retain the reviewed dataset ID and update its revision and result reference. Every mutation increments revision. Preview does not mutate metadata. Re-extraction always creates a new UUID even for identical rows.
- One committed dataset per tab, at most one lazily staged dataset for an active producer. Forks share unmodified row arrays; transforms create replacement arrays, not unbounded copies. Bounds: 2000 rows, 20 table value columns plus identifiers, 4096 characters per cell, 512 KiB compact row budget, and 2 MiB serialized export cap. Existing extractor-specific bounds remain. No automatic persistence.

## Result authorization and native export

Extension result validation requires a completed status, enabled compatible installed definition, matching ID/version/digest, operation ID, dataset ID/revision, producer, tab, document and origin. Non-dataset findings have no dataset export authority. Replacement, manual derivative, another producer, changed revision, removal/disable/update/quarantine, or document invalidation makes old extension data authorization unavailable. Revoking an extension does not delete unrelated data (nor infer ownership from equal content).

Use extension export <id> csv|json for extension-owned datasets; generic export csv|json is for current manual/workflow datasets. A deliberate manual extraction or transformation is a separate user operation and can create a manual derivative; this does not grant the extension a new capability. Before the native dialog and again after it returns, the main process checks the exact dataset object and identity, current scope, active tab, cancellation and extension authorization. It serializes only after the dialog and revalidates immediately before initiating the user-selected write. Writes already dispatched to the OS cannot be undone. Native save selection is the only source of destination paths. CSV formula protection and JSON layout are preserved. Private manual datasets are memory-only unless the user explicitly exports; private extension/workflow execution remains denied.

## UI and cleanup

The Datasets workspace uses observation-only dataset view [offset] [limit] for committed status, bounded pagination, producer, revision, column count, origin and actual reviewed export availability. Controls use existing registered commands. Manual transformations revoke extension result authority. Clear requires confirmation in this workspace. Operations shows dataset state alongside existing redacted step status. Tab/document changes reset the workspace request context. Navigation (including in-page changes), debugger/frame detachment, crashes, zoom-related document invalidation, target disposal, tab close and shutdown invalidate data; cancellation discards job staging. Tab switch aborts the running operation but preserves independent committed data for that tab unless document invalidates.

## Verification

The intermediate paired CI at 8fc518763db53119e2adde3f535ee999821df0c9 passed 107/107 tests (85 existing + 22 ownership regressions), native identical-content manual replacement, packaging and sandboxed launches. Push 49716991481; PR 49717000101. Subsequent revisions add committed dataset workspace, bounded publication, finalization failure, cross-tab/private scope, staged preview isolation, native workflow replacement and a native navigation-during-save test. Final revision 5b3616fcefa8fd5272830832ef6442a1f259ed6c passed paired CI [49717725746](https://github.com/0xBokare/zero-brouser/actions/runs/49717725746) and [49717737024](https://github.com/0xBokare/zero-brouser/actions/runs/49717737024): 111/111 unit tests, native manual/workflow replacement, committed dataset workspace, navigation during native save rejects write, profile regression, build, sandboxed launches and AppImage. [AppImage](https://github.com/0xBokare/zero-brouser/actions/runs/49717737024/artifacts/16962062571). Phase 7.2 closed.

No executable script runtime, new privileged bridge, remote filesystem access, persistent dataset history, independent professional audit, or public release is implied.
