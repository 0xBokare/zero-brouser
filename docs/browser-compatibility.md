# Browser compatibility — Phase 10

Classification is based on source inspection and controlled Electron/X11 fixtures, not a claim of full Chrome compatibility. Public websites, physical GPU, codecs and Wayland still need actual maintainer testing.

| Capability | Classification | Evidence / boundary |
|---|---|---|
| Create/switch/close/reorder tabs | Implemented | Native browser shell; tab cap retained |
| Back/forward/reload/stop | Implemented | Browser navigation controls and keyboard routes |
| Address and search | Implemented | HTTP(S) navigation and search; local suggestions |
| Search engine configuration | Partial | Existing preference controls; real provider compatibility unverified |
| History/bookmarks | Implemented | Local nonprivate stores; privacy controls |
| Session restoration | Missing | No automatic restoration of arbitrary tabs or sensitive URLs |
| Page zoom | Partial | Global bounded zoom, not full per-site persistence |
| Fullscreen | Partial | Native window support; physical fullscreen/video behavior unverified |
| Text selection | Implemented | Native selection and clipboard routes |
| Clipboard editing | Implemented | Actual X11 clipboard and destination assertions; Wayland pending |
| Context menus | Partial | Native editing and safe HTTP(S) link actions; not Chrome's complete menu |
| Find in page | Implemented in Phase 10 | Native search, bounded text, document scope, next/previous, close |
| Open link in new tab | Implemented in Phase 10 | Native explicit HTTP(S) action; preserves private context; popup policy unchanged |
| Downloads | Intentionally restricted | No general download manager; reviewed tool exports are distinct |
| User file uploads | Unverified | No new host filesystem API or permission grant |
| PDF viewing | Unverified | Do not promise embedded PDF support |
| Audio/video | Unverified | Codec, GPU, DRM and permissions not qualified |
| Popups | Intentionally restricted | No arbitrary new windows from guest content |
| Website permissions | Intentionally restricted | Existing secure default-deny policies |
| HTTP authentication | Missing | No reviewed authentication UI |
| Cookies/site data | Partial | Existing privacy deletion controls, not complete per-site manager |
| Private browsing | Implemented | Separate ephemeral session; disposal checks |
| Certificate errors | Intentionally restricted | No certificate bypass; controlled TLS regressions |
| External protocols | Intentionally restricted | HTTP(S) allowlist; no unrestricted OS dispatch |
| Page crash/recovery | Partial | Existing cleanup/recovery routes; physical stress needed |
| Multiple monitors | Unverified | Real display topology required |
| Display scaling | Unverified | Physical DPI/fractional scaling required |

## Native screenshot review

Downloaded and inspected the actual Phase 9 diagnostics archive (run 49769131176, artifact 16983499082, revision 0424c6e). New tab owl mark/wordmark, toolbar, About, browser-only, DOM/inspector, extensions/network/security, menu, approval and floating terminal title/welcome/prompt visible. The docked terminal capture was blank before xterm painted; floating workspace capture was white after restore; suggestion capture did not show the list. These are evidence defects, not proof of a persistent runtime defect. Phase 10 adds readiness gates and extracts packaged icon files for inspection. Desktop launcher appearance still requires a real desktop. See exact CI and screenshot links in PR #10.

## Defects and remedies

Find field initially lost focus to the omnibox during mount; native regression exposed this and left a search strip affecting later viewport measurements. Focus is synchronized after mount and test teardown closes the strip. Native editing actions use captured context only, safe URL checks and current scope validation. The context-menu regression drives actual X11 menu actions and checks synthetic clipboard bytes and input values. No real-world compatibility test is inferred from local fixtures.

Maintainer: use docs/physical-testing.md to record ordinary website results (e.g. example.com, Wikipedia, MDN) without credentials, private data, CAPTCHA/DRM bypass or security exceptions.

Phase 10 revision da387599: downloaded packaging diagnostics 16987455678; visually confirmed rendered docked terminal, restored floating workspace, approved mark and wordmark, About and native find highlighting. Inspected all seven extracted PNG launcher icons (16–512 px) and desktop entry (Name=0xOwl, Icon=zero-brouser, stable identifier). Omnibox capture still lacked visible list despite DOM assertion; tightened capture to wait for native viewport below the list and keyboard-selected option. A real installed desktop launcher is still unverified.

Further native omnibox evidence: the complete pasted query was visible but no title match existed. History recorded at did-navigate before the final page title. Phase 10 refreshes only existing history entries after successful load, preserving visit time, private exclusion, opt-out and clear-history behavior; the library refreshes after loading changes. The native regression waits for the actual stored title, enters the exact query, then verifies visible viewport and selected option. New tests are subject to revision-bound CI.

## Phase 10.1 capability audit (implementation, qualification separate)

| Capability | Classification | Root cause / new boundary |
|---|---|---|
| Downloads | Implemented source, native verification pending | Previously globally prevented will-download; new reviewed DownloadItem path, native destination, async staging, progress, cancel/pause/resume, folder, bounded history |
| Upload | Unverified until native fixture passes | Native Chromium chooser, not a privileged upload API; single/multiple/cancel/drag/drop need real verification |
| Website permissions | Partial | Global deny replaced only for narrowly scoped notifications; devices and background checks denied |
| Site information | Partial | Origin, connection state, permission decision, root-matching cookie count, exact supported storage deletion; no raw cookie values or broad domain deletion |
| Session restore | Implemented source, native restart tests pending | Previously startup always add(); opt-in clean root-only snapshot, lazy normal tabs |
| PDF | Partial/unverified | Controlled two-page PDF download fallback; embedded PDF viewer, page nav, text/find/zoom not qualified |
| HTML5 media | Unverified until native fixture passes | WAV PCM and VP8 WebM probe; ordinary codecs and real output/DRM not assumed |
| Context menus | Partial | Existing edit/link actions plus copy link, Save Link As, back/forward/reload; no direct privileged inspection bypass |
| Keyboard | Implemented source | Ctrl+J/H/D, Ctrl+Tab/Shift, Ctrl+Shift+T, F11; legacy shortcuts retained |
| Popups / HTTP auth | Restricted / missing | Unexpected window.open denied; explicit context new tab; secure credentials prompt deferred |
| Site cookies | Partial | Count matching root, no raw values; exact domain cookie deletion deferred |
| Private close / recovery | Partial | Cancel private downloads and revoke permissions, legacy partition isolation; OS chooser, device behavior and actual long soak pending |

Other Phase 10 classifications remain unless superseded above. Actual native results are revision-bound in PR #11. No full Chrome compatibility or physical claim.

## Verified Phase 10.1 baseline and follow-up
Exact source `075ed93a1ec7f3feeb7ae2fc9340032a2068157a` passed [push](https://github.com/0xBokare/zero-brouser/actions/runs/49786671309), [PR](https://github.com/0xBokare/zero-brouser/actions/runs/49786680128) and [stability](https://github.com/0xBokare/zero-brouser/actions/runs/49786671308): 162 tests, 12 historical and 10 essential native stages, four session restart checks, native HTTPS download, zero npm audit findings, sandboxed packaging and retrieved SHA-256 `34304ad68a81ad6e48c4bccc77f698747ae3020b436051cf7e2e34db73eb6bb8`. [Candidate](https://github.com/0xBokare/zero-brouser/actions/runs/49786671309/artifacts/16993688487). Earlier pending statements refer to superseded revisions. Follow-up adds actual private and multiple-file chooser, exact-origin storage regression, bounded repeated download batches, private partition cleanup and native PDF capability probe; new tests require exact-head CI. PDF probe is diagnostic, not proof of rendering or navigation support. Device permissions and arbitrary popups remain denied; no credential UI or broad plugin enablement. Physical, independent, legal and integration gates remain open.

Observed follow-up aa95e8a9: native private upload + cookie purge and exact-origin localStorage isolation passed on push and PR. Actual diagnostic screenshot shows Chromium PDF viewer with two page thumbnails and readable fixture text; no plugins enabled. Electron 41+ PDFs use out-of-process iframes in the same WebContents (official breaking-changes documentation). Native navigation, page-two and zoom capture added; full PDF find/text selection/print behavior remains separate. Earlier multi-file and repeated-download attempts exposed xdotool same-position synchronization timeout and active interrupted transfer staging; test now uses actual pointer movement without blocking --sync, isolates dialog workers, and waits for terminal interrupted transfer state. No relaxation of native assertions.

Follow-up f37126ed: native PDF navigation (built-in extension frame in same sandboxed WebContents), actual private upload/cleanup, exact-origin localStorage isolation, media/F11 and twelve repeated native downloads all passed in push logs. All download batches had zero staging directories and two live contents/one window; GTK multi-file driver still failed at directory-entry step. Updated driver seeds the two-file directory by actual single selection and adds independent GTK native drag/drop fixture. Public probes example.com, IANA and MDN passed at 3b12e9a8, and 1/5/10-tab metrics were captured by extended workflow 49791233110. See PR #11 for exact head qualification.

At d1add9dd, native multi-file selection passed on both push and PR; 14/15 native essential stages and 163/163 unit tests passed. Drag/drop remains unqualified (GTK fixture timed out); the next diagnostic records source and target events to distinguish native input, target routing and file transfer. PDF find/selection/printing still unqualified. No new packaged candidate until all required gates pass.

Additional PDF control diagnostic: exact marker copied by native selection, browser find result, reviewed viewer Save As byte comparison, and native print-dialog cancellation are measured individually. Unsupported controls remain unverified; a green diagnostic workflow alone is not a pass. Existing download fallback remains separate. Device permissions are still blocked because revocation of active media/device access and background permission lifecycle have not been safely qualified.

## Current Phase 10.1 qualification (supersedes earlier pending descriptions)

Exact de290296eee5befaaebc5a288ef469f46144309d: [push](https://github.com/0xBokare/zero-brouser/actions/runs/49799309914), [PR](https://github.com/0xBokare/zero-brouser/actions/runs/49799322033), [extended](https://github.com/0xBokare/zero-brouser/actions/runs/49799309911) passed. 163 unit tests, 12 historical and 15 essential native stages, four restart checks, 12 repeated downloads. Native single/multiple/private selection and trusted GTK file drop compared actual bytes; native PDF viewer rendered two pages and four extended controls (selection/copy, search, reviewed save, print cancellation) passed. WAV/VP8 playback and F11 passed in fixtures. Root-only opt-in normal session restoration qualified. Exact-origin supported storage clearing qualified; cookie deletion remains restricted. Public example.com/IANA/MDN probes passed; not universal website compatibility. Physical printer, real devices, geolocation, broader codecs, physical display and independent review remain open. Phase 10.2 changes require fresh qualification.
