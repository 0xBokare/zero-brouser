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
