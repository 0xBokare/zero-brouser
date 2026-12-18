# Phase 14.3 · Browser qualification

Baseline 211cbbc and SDK 7e11afa passed all 13 applicable Phase 14.2 runs. The old optional shell skips were covered in the dedicated native suite. Historical [Phase 13](phase13-acceptance.md) and [branding](phase14.2-acceptance.md) records retain their original evidence. Read the draft PR for results by commit.

| Priority | Finding and disposition |
|---|---|
| Critical | No confirmed critical regression in this internal review. A release still needs independent assessment. |
| High | Raw stop notifications lacked interval identity. Gate delivery by document, tab, subscription and valid scope. Validate before offering a load event. |
| High | Long-run resource behavior had only a five-session sample. Run the separate installed SDK endurance matrix. |
| Medium | Keyboard pairing had no focused copy action and repeated client controls lacked grouping. Add masked-code keyboard access, Escape dismissal, groups and a generic safe alert. |
| Low | README still said the independent SDK was deferred. Link to current installation and protocol limits. |
| Manual verification | Physical Kali, FUSE, Wayland, assistive technology, independent security, licensing, provenance and name clearance. |
| Future phase | Expanded automation is out of scope. No protocol, grant, version, release or branding changes. |

## Internal security and accessibility review

The trusted preload accepts validated actions from the main renderer. Service changes require foreground focus. Remote pages use isolated sandboxed WebContents without the shell preload, filesystem APIs, pairing secret, Node or debugging bridge. Local Unix sockets use private directories and owner-only permissions. Existing transport and native regressions exercise one-use expiry, revocation, active normal tab and document binding, origin redirects, private denial, request and output limits, backpressure, cancellation, sensitive fields and shutdown. The test peer sees synthetic data only. No credentials are placed in shell startup. Camera, microphone and geolocation remain deferred and denied.

The keyboard probe activates Connect Application with Return, checks password masking and focus on Copy, then dismisses with Escape. Hiding a code does not revoke it. Stop all invalidates outstanding authorization. Native dialogs retain cancel defaults. Review keyboard-only approval, focus return and announcements with a real screen reader on both themes using the [physical checklist](physical-kali-acceptance.md). This is internal testing, not certification.

## Distribution

On 18 December 2026 both [PyPI](https://pypi.org/pypi/bowl-sdk/json) and [npm](https://registry.npmjs.org/@bowl%2fsdk) returned 404. Neither reserves the name or proves npm scope ownership. The [same-name repository](https://github.com/PetarRan/bowl) resolved at 2fbb4e0. Preserve MIT license files, the original overhead vector provenance and the [rename checklist](repository-rename-checklist.md). Existing Chromium, native runtime, third-party notice and source-delivery reviews remain open. No release authorization.
