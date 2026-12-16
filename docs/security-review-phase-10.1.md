# Phase 10.1 internal security review

This is an internal engineering review, not independent assurance. Source changed; exact head qualification is separately recorded in PR #11.

| Surface | Control / residual risk |
|---|---|
| Download origin and redirect | Main session identity, active scope, recent native gesture/explicit ticket, supported HTTP(S) chain, no HTTPS downgrade; Electron will-download does not guarantee gesture origin, native chooser required |
| Destination and filenames | Strict names, bounded size/count, owned 0700 staging, user-chosen absent destination, symlink/identity check, exclusive copy, 0600/no-clobber link; no auto-open, same-user hostile FS outside scope |
| Native upload | Standard Chromium file input/chooser, synthetic bytes only; no privileged upload IPC, existing automation sensitive input restrictions; multiple/drag/drop and real site compatibility require verification |
| Website permissions | Request and check handlers, exact main-frame origin/document, current active scope, native approval, expiry/reset; notification only, null background checks denied; device/clipboard/display/DRM default deny |
| Site storage | Exact origin native confirmation for localstorage/indexdb/cachestorage/serviceworkers; cookie values never shown; shared-domain cookie deletion deferred |
| Session persistence | Explicit opt-in, root-only, limited, atomic clean snapshot, consumed before GET; private and approvals excluded; no crash loop |
| Media/PDF | Existing sandbox, no new guest privileges or DRM; WAV/WebM and PDF fallback fixtures, embedded viewer qualification open |
| Popups/authentication | Arbitrary popup still denied; explicit context new tab; HTTP authentication prompt deferred because secure credential lifecycle not qualified |
| IPC/automation | Existing exact trusted sender/frame, strict scopes; new browser-only endpoints do not grant terminal/workflow/extension capabilities |
| Lifecycle/resource | Bounded transfers, cleanup and cancellation; crash can leave owned temporary files, longer soak/physical testing required |
| Supply chain | No new runtime dependencies; pinned Electron 45.7.0, npm lock and historical checks; ffmpeg fixture generation is CI-only; native inventory and independent advisories review remain gates |

Retain Chromium sandbox, context isolation, disabled remote Node/preload, default TLS, no unrestricted CDP, shell, filesystem, guest JS or sensitive action approval relaxation. Verify actual bytes and origin isolation; do not claim legal/security certification. See threat-model.md, website-permissions.md, download-manager.md and testing.md.

Follow-up review: release terminal DownloadItem listeners and cancel closure, bound completed records; normal private tab close explicitly purges ephemeral session after destruction. No new privileged PDF bridge or permission categories. Native fixture origin/storage tests, private/multi-file and download batches require qualification. Electron permission check callbacks may have no WebContents, and media stream revocation is not established; default deny remains. See https://www.electronjs.org/docs/latest/api/session.
