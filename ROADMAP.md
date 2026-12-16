# Roadmap

Phase 2 candidate: registry, references, isolated inspection, native input subset, private tabs, snapshot inspector and desktop test harness. Runtime verification and reviewed lock completed in Phase 2.1. Next: TypeScript/React/Tailwind/Vite/xterm/Zod/Vitest migration, true live DOM events and shadow/frame support, reliable native select/press/scroll and dynamic wait, exports with formula protection, stronger cancellation and permissions, settings/bookmarks/history/downloads, accessibility and resize validation. Future: isolated scripts, workflows, extensions, network and security tools. No stable release until acceptance tests pass.

Phase 2.1: reviewed lockfile and npm ci verified; diagnostic runs confirm missing pointer delivery. Native click/double-click and complete desktop harness verified; supported Electron 45.7.0 and lock adopted. The expanded desktop and sandbox-preserving packaging checks passed in run 49518072925. Remaining: compatible build dependency remediation, broader crash and unresponsive-debugger recovery, cross-platform input/packaging validation and independent security review before a stable release. Major renderer migration stays deferred.

Phase 2.2 candidate: typed React renderer and xterm terminal; modular trusted IPC, permissions, viewport, settings and session policies; local browsing library; full references retained. Expanded desktop, visual restoration and sandboxed packaging passed in [CI 49526785548](https://github.com/0xBokare/zero-brouser/actions/runs/49526785548); review PR #2 before merging. Vitest deferred because of an npm optional-peer resolution failure; node:test remains in use. Full main-process TypeScript migration, reliable hard recovery for unresponsive debugger operations, short reference aliases and broader distribution validation remain future work. No scripting, AI agents, extensions or cloud services in this milestone.

## Phase 3 candidate
Advanced discovery and interactions, bounded dynamic monitoring, frame context, semantic role/name targeting, structured extraction and native save exports. Remaining validation: full current-head CI, native export dialogs, broader UI/monitor races, closed shadow roots and cross-origin frames (unsupported), hard recovery for unresponsive debugger calls and independent security review. Do not merge if mandatory checks are unresolved. Workflows, scripting, AI and extensions remain future phases.

## Phase 4

Declarative workflows first: strict plan, shared gateway, local library/editor, opt-in recorder, foreground operations and bounded conditions/assertions. Phase 3 gate verified and merged. See docs/phase-4.md for CI. Remaining: defensible executable JS isolation, script editor/library, richer recording and same-origin frame workflows; do not enable until independently tested.

## Phase 4.1
Stabilize native import, orderly shutdown, runtime parameters and reviewable approval. Local script drafts and future host-call schema exist; executable JS, verified resource isolation and full maintained IDE remain gated by ADR 0001. Phase 5 remains deferred.

## Phase 5
Network and security workspaces, local passive evidence, approved inert validation and report exports. Deferred: full HAR, deeper frame/storage/TLS coverage, independent security workflow permissions, persistent encrypted evidence, Phase 4.2 isolated runtime and extensions. No stable release.

## Phase 6
Declarative local extension SDK and manager, six bundled packages, reviewed install/update and scoped execution. Deferred: signed publisher trust, archive resources, online marketplace, executable plugins, extension UI APIs, scheduled automation, native HTTPS fixture and isolated Zero Script runtime.

## Phase 7 stabilization and candidate preparation
Verified internal extension/data ownership, context isolation, privacy, onboarding and scan optimization. Current work: supply-chain remediation, native certificate/stability checks, release inventory/SBOM, simulated alpha compatibility and maintainer acceptance. No publication until independent review and remaining release gates accepted. Phase 4.2 executable script runtime remains deferred.

## Phase 8 native browser experience

Implementation on draft PR #8. Browser-first shell, docked/native floating tools, clipboard diagnostics and reviewed sessions. Completion depends on native X11 regression, actual artifacts and maintainer physical acceptance. No publication or merge authorized.

Phase 8 automated qualification: passed at `22aa2942f7137e26ff865efd30519f9e12530e38`. Internal unsigned Linux candidate ready for physical maintainer retest. No merge/release without authorization; see docs/phase-8.md.
