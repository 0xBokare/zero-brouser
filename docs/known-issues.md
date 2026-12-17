# Known issues and unverified areas

- Approved-logo Phase 9 revision 0424c6e passed automated qualification; Phase 10 current-head qualification is separate and physical acceptance is pending. Neither is a public release.
- Physical Kali Linux, Wayland, FUSE, real dragging/resizing, multiple displays and accessibility remain unverified.
- Historical withdrawn-name intermediate 38aff8d passed floating terminal and workflow/script editor clipboard and actual Phase 8 source profile upgrade/rollback. Approved Phase 9 source and packaged default profile checks passed. See Phase 10 browser-compatibility.md for current clipboard and visual evidence.
- Individual sensitive click, type and key operations still require existing reviews; no arbitrary automation session is allowed.
- Public npm/runtime display names changed; legacy bootstrap aliases and storage identifiers retained. No npm publication.
- No executable scripting/extensions, unrestricted CDP, shell execution or background clipboard.
- CI resource measurements must not be treated as physical i3-4130 results.
- No signing, attestation, public release or repository rename approved.

- Potential name overlap with existing Owl Browser automation product; package registry and trademark clearance unconfirmed. Do not publish before review.

- Downloads and popups intentionally denied; no general session restoration, HTTP authentication UI, site-data manager or complete Chrome compatibility. PDF, media, file picker, physical scaling and real websites remain unverified.

## Phase 10.1
Phase 10 baseline 7cbbf06 green (153/12/300); new feature CI separate. Download paths reject overwrites and symlink parents; no auto execution, malware detection or persistent history, unsupported filesystems fail closed, abrupt crash may leave temporary staging. Direct downloads require recent native scope; use Save Link As where navigation invalidates it. Notification only, no allow-once/persistent/device/background grant. Cookie deletion excluded from origin storage reset; site count matches root path only. Root-only opt-in clean session restore, no POST/private/deep links or crash-loop replay. Native upload multi/drag/drop, embedded PDF, media codecs, HTML fullscreen, real websites and physical Wayland remain unqualified until actual evidence. Arbitrary popups and HTTP auth remain restricted/deferred. No public release.

## Current status — Phase 10.2

The Phase 10 and early 10.1 notes above are historical, not current restrictions on successfully tested functionality. At de290296eee5befaaebc5a288ef469f46144309d, general reviewed downloads (including 12 repeated), native single/multiple/private uploads and GTK drag/drop, PDF render/search/select/copy/reviewed save/print cancellation, root-only session restoration and fixture playback/F11 passed. No automatic popups or HTTP auth; no device access or real geolocation, no verified ordinary webpage or physical printing, no universal codec/DRM support. Physical Kali, complete accessibility, independent security, legal and signing/provenance remain release gates. See phase-10.2-audit.md. No release authorization.

## Phase 10.3 current

Native printing is verified virtually at f7479c4, not physical; CUPS Unicode extraction may be garbled. Camera/mic/location remain denied; deferrals approved 2026-12-17. Electron 45.7.0 baseline superseded by 45.8.0 security release; new runtime CI/advisory review pending. See authoritative phase-10.3.md for remaining gates.

## Approved first-alpha limitations

Maintainer decision recorded 2026-12-17 (0xBokare): camera, microphone and geolocation are explicitly deferred for the first alpha of 0xOwl 0.0.1. Production access remains denied in normal and private sessions; no provider, credentials, synthetic devices or coordinates are enabled. This is a scope decision, not positive-device qualification or a waiver of denial regressions. Reopening requires separate approval and safe lifecycle qualification. No authorization to merge, rename, sign, attest, tag or publish.
