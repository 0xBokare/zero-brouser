# Trust boundaries

Local BrowserWindow and floating tools load only trusted built renderer files with restricted preload. Remote WebContentsView has no privileged bridge. Main identifies exact WebContents and main frame, not a caller-supplied role or tab ID. Tools additionally require document context and applicable visibility. All remote titles, names, labels and captured metadata are untrusted even when displayed locally.

Fixed native and CDP operations are chosen in trusted source; caller input is data, not executable source. Scope changes invalidate references, challenges and permission records. Privileged clipboard requires native window and renderer focus; paste validates active document after reading. File destinations originate in native dialogs; exclusive staging and revalidation reduce path/race risks but do not isolate a malicious same-user filesystem process.

[IPC architecture](../developer-guide/ipc-architecture.md) · [Diagrams](../developer-guide/diagrams.md) · [Source map](../developer-guide/source-code-map.md) · [Threat model](threat-model.md).
