# Local project workspace

Open the browser menu → Local project, or the Project tool in the workspace. The native folder chooser can select an existing folder or create one. The app initially opens a single canonical root in Restricted mode. Open/inspect/edit text files without trust; explicitly trust only known projects to launch local code. The application does not read project tasks/configuration for execution, source .env files, install dependencies or activate extensions.

The explorer and editor are a main-window tool (dock or expand); the native browser remains independently accessible. The terminal can start in the project root or in a selected directory. Recent project paths (up to ten) are saved in the application profile. Reopening a recent project requires a new trust decision. Root handles, trust, editor buffers and shell sessions are application-lifetime memory. Project switch/close requires discarding unsaved changes explicitly and stops app-owned sessions. Project editor buffers are not a substitute for saving files or backups.

See [file explorer](file-explorer.md), [code editor](code-editor.md), [workspace trust](workspace-trust.md), and [local execution](local-script-execution.md).

Phase 12.1 adds bounded recursive filename search, directory-change notifications, per-file editing state, explicit external conflict resolution and compatible interpreter/working-directory controls. The editor remains a main-window tool. Root replacement invalidates trust and requests terminal cleanup; close/reopen the project rather than continuing on the previous identity. See [acceptance](phase12-acceptance.md) for the scoped verified results.

Phase 12.2 keeps the explorer's descriptor-relative project scope separate from the user-authorized shell, which may access any host path permitted by the OS. Explicit custom interpreter paths can be selected for Run File after trust and native confirmation; no automatic executable discovery or environment activation occurs. Unconfirmed terminal cleanup is surfaced rather than silently discarding a potentially live process. See [native terminal quick start](native-terminal.md).
