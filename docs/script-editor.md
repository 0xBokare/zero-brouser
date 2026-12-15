# Editor status

The Workflows workspace provides a local JSON editor and searchable CRUD library, duplicate, import/export, preview and explicit approval. The Scripts workspace explains that executable JavaScript is unavailable. Monaco, JS autocomplete, script storage/execution and source-level error mapping are deferred until isolation is verified. No remote editor resources or relaxed CSP.

## Phase 4.1 draft editor
Local React textarea, syntax-colored preview, proposed API insertion suggestions, syntax checks with line information when available, local search/create/edit/rename/save/duplicate/delete and native draft JSON import/export. Source max 32 KiB, library max 50 drafts / 2 MB. Imported drafts never run. Run control explicitly disabled. CodeMirror 6 is evaluated but not integrated; no CDN or CSP relaxation.
