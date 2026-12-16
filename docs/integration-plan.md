# Stacked integration plan — authorization required

Snapshot inspected December 16, 2026. All PRs 4–10 open, draft, unmerged and reported mergeable. No submitted reviews or review threads on PRs 4–9 at inspection; this is not approval. Main base d3eb3e1f800af2bd4ff5fd19fbb6e911657cda9e.

| PR | Head | Base branch | Historical green push / PR |
|---|---|---|---|
| 4 | 03759a409a6aac01245b051df653ee2f269c96f8 | main | 49554798741 / 49554810395 |
| 5 | 250e6201238b5885076e329f553913d46103308a | phase-4/script-engine-workflows | 49594866876 / 49594893612 |
| 6 | 67fd0703b16f75d247bb8848c72b2b3859a66633 | phase-5/network-security-workspace | 49597597119 / 49597615737 |
| 7 | cbd08edc47a641d4db1bc97ac1e1d489817947ac | phase-6/extension-sdk | 49727035889 / 49727045563 |
| 8 | fa3a8c674cc3d5ca7c31ddd07b7d50b52220ecfc | phase-7/alpha-release-hardening | 49747129955 / 49747138323 |
| 9 | 0424c6e19955eca0228eb6326bc4ea538759ca6d | phase-8/native-browser-experience | 49769131176 / 49769143324 |
| 10 | See live PR #10 | phase-9/0xbrowser-rebranding | See exact current CI |

PR 8 also has later failed push 49757590338 (focused X11 desktop stage). Green historical runs are evidence, not a waiver; resolve/requalify actual integration before merging.

For each PR in numerical order: obtain maintainer authorization, review changes and unresolved findings, check exact head/base and actual merge result, use history-preserving merge commit, verify fresh CI on actual integration SHA. Only after successful integration retarget the next stacked PR to main, inspect resulting diff and rerun CI. Stop on conflicts, changed heads, failing CI or unresolved findings. Do not merge, retarget, delete branches, rewrite history or force-push without authorization. Phase 10 follows #9 after physical and review acceptance.

## Repository rename

Proposed 0xBokare/0xOwl; owner authorization required. Confirm availability at execution, resolve Owl Browser/OwlXBrowser confusion and obtain legal review. Preserve repository identity/issues/PRs/history/Actions/evidence via in-place rename; never create a replacement repository. Before rename inventory remotes, CI links, metadata, docs, integrations and package URLs. After authorized rename verify redirects, update remotes and links, recheck integrations and preserve historical URLs. No rename now.

## Phase 10.1 and Phase 10.2
Phase 10 exact head 7cbbf06c6bfefd5a7ba23461e48324671612bfb2 green in push 49777244312, PR 49777257023 and stability 49777244278. Main remains d3eb3e1f800af2bd4ff5fd19fbb6e911657cda9e. PRs #4–10 inspected open/draft/unmerged/mergeable. Draft #11 base phase-10/stabilization-integration. Sequence #4→#5→#6→#7→#8→#9→#10→#11 only after explicit authorization, actual merge revision fresh CI, then retarget next with approval; stop on failure, conflict or security blocker. Phase 10.2 physical/independent review, name/legal, inventory/provenance, accessibility and authorized rename before Phase 11. No history rewrite, branch deletion, release or version change.
