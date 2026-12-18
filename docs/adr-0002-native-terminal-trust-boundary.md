# ADR 0002 — Trusted local development and native terminal boundary

Status: accepted for Phase 12 implementation, pending qualification. The isolated browser script runtime ADR 0001 remains unchanged.

Baseline: Phase 11 990e7383cccae37645471ae681fc5b8b6c10d6dd, push/PR CI and documentation successful. The SDK repository is empty and is not modified. This branch depends on draft PR #16, not the outdated default branch.

## Design

The trusted main process owns native sessions; the current primary terminal renderer is only a view. The existing bowl > console and browser gateway remain separate. Linux PTY ownership, process cleanup, bounded output and explicit user actions never cross into guest content. No network server, SDK credential, CDP or eval route is added. Local programs have the user's ordinary OS authority.

Node-pty is the primary evaluated native addon (MIT, Linux support; Linux builds need actual Electron compatibility testing and native packaging). Electron 45.8.0 embeds Node 24.24.0; a host Node ABI build cannot be presumed compatible. The local execution environment cannot resolve GitHub/npm DNS. Rather than introduce unverified binaries or hand-edit a native dependency lock, the initial Linux implementation uses the system CPython 3 standard library's Unix PTY primitives (forkpty, ioctl TIOCSWINSZ, process groups). It is a genuine controlling terminal, not a command parser. The small application-owned helper must be unpacked from ASAR and executed by the fixed system interpreter, not downloaded. Python 3 is a documented Linux runtime prerequisite for this backend. Node-pty remains a possible later backend, not an installed dependency.

Only explicitly selected executable profiles may be started. The trusted main process validates profile identifiers and project trust; script runs use argument vectors rather than shell interpolation. Terminal output is untrusted, bounded, and control-string side effects are filtered. Ordinary ANSI/CSI rendering remains available. Do not enable links, OSC clipboard handling or automatic command execution. Native terminal state is process-lifetime memory, not command restoration on restart.

Single active project root selected by native folder dialog; fresh projects are restricted. Inspect/edit without executing. Trust is an explicit native confirmation, scoped to the current root identity and application session; revocation closes application-owned sessions. No project-supplied settings, env files, extensions or tasks load automatically. Shell execution may access outside the project; the controlled explorer may not. Linux descriptor-relative operations, symlink rejection, size limits and optimistic conflict checks are required; same-user concurrent mutation cannot be treated as an OS sandbox. No special files or hardlink writes.

CodeMirror 6 is the preferred modular offline editor (smaller modular architecture than a full Monaco worker/language-service stack). Its exact lock and CSP behavior must be verified before adoption. Existing browser script drafts remain compile-only.

## Future protocol boundary

Phase 13 will specify an authenticated, opt-in, scoped local transport with capability and tab/document binding, expiration, revocation, bounded operations and audit. Phase 14 will implement separately reviewed Python and JS/TS SDK clients. No callable SDK exists now.

Phase 12.1 retains the CPython PTY helper and CodeMirror. Group visibility authorizes bounded read/resize for each visible group's selected session, not all sessions; input remains focused and globally selected. Directory watches and filename search remain inside the descriptor-relative project service, with explicit bounded resources, cancellation and root invalidation. No protocol, SDK or arbitrary remote browser IPC is introduced. See [qualification](phase12-acceptance.md).

Phase 12.2 retains Linux CPython forkpty and isolated helper execution. Host PATH and normal session variables are preserved with explicit launcher/runtime-injection filtering. Selected system shell invocation and custom venv path semantics are retained. User-controlled shell can invoke ordinary sudo, with no privileged app process, credential interception or sudoers edits. Cleanup reports observed surviving descendants and helper loss honestly; it cannot contain arbitrary elevated or daemonized programs. Explicit preference metadata contains only mode/profile, not process data. Phase 13/14 remain separate.
