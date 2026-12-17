# Downloads and uploads

Use ordinary native file chooser for upload (including tested multiple and drag/drop paths); inspect destination and use non-sensitive files. No arbitrary programmatic filesystem upload API. Download from an active reviewed document or explicit Save Link As; native Save As approval is required and risky extensions warn separately. No overwrite or automatic execution.

The transfer starts in app-owned temporary staging, then an exclusive destination-directory stage; checks precede no-clobber publication. Up to three concurrent transfers, 40 retained records and 2 GiB per transfer. Ctrl+J opens download status; pause/resume where supported, cancel and remove completed records. Retry only eligible original reviewed links, not arbitrary POST/signed URL replay. Private rows are scoped to their originating tab and canceled/drained on close. Saved files remain.

Abrupt crashes can leave owned staging. Do not delete arbitrary files. No malware scanner. [Native download manager](../download-manager.md) · [Compatibility](../release/compatibility.md).
