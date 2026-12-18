# Stacked integration plan — authorization required

> Historical pre-Bowl record. See the [current migration](bowl-identity-migration.md) for naming and repository status.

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

## Live Phase 10.2 inspection (2026-12-16)

Main base d3eb3e1f800af2bd4ff5fd19fbb6e911657cda9e; PR #10 head 7cbbf06c6bfefd5a7ba23461e48324671612bfb2, base #9; PR #11 head de290296eee5befaaebc5a288ef469f46144309d, base #10, push 49799309914 and PR 49799322033 completed success. Live #4–11 heads match prior table plus these exact SHAs; all open/draft/unmerged/reported mergeable, no submitted reviews. Branch protection and external integrations not fully inspectable here. Proposed name lookup returned 404, not legal clearance. Phase 10.2 branch based on #11. Integrate #4 through #11 then Phase 10.2 only upon explicit authorization and required reviews/current checks; stop on changed head, unresolved security or failure. No automatic retarget/merge/rename/sign/publish.

## Phase 10.3 live snapshot — 2026-12-17

Repository ID 1497464971, public, default main, merge commits enabled. Proposed 0xBokare/0xOwl lookup returned 404; not a reservation or clearance. Main remains d3eb3e1f800af2bd4ff5fd19fbb6e911657cda9e. #4–12 all open, draft, unmerged, reported mergeable; zero submitted reviews. Branch protection/ruleset details not exposed by connector; verify them independently before any authorized merge.

| PR | Exact head | Exact base SHA | PR CI |
|---|---|---|---|
| #4 | 03759a409a6aac01245b051df653ee2f269c96f8 | d3eb3e1f800af2bd4ff5fd19fbb6e911657cda9e | 49554810395 success |
| #5 | 250e6201238b5885076e329f553913d46103308a | 03759a409a6aac01245b051df653ee2f269c96f8 | 49594893612 success |
| #6 | 67fd0703b16f75d247bb8848c72b2b3859a66633 | 250e6201238b5885076e329f553913d46103308a | 49597615737 success |
| #7 | cbd08edc47a641d4db1bc97ac1e1d489817947ac | 67fd0703b16f75d247bb8848c72b2b3859a66633 | 49727045563 success |
| #8 | fa3a8c674cc3d5ca7c31ddd07b7d50b52220ecfc | cbd08edc47a641d4db1bc97ac1e1d489817947ac | 49747138323 success |
| #9 | 0424c6e19955eca0228eb6326bc4ea538759ca6d | fa3a8c674cc3d5ca7c31ddd07b7d50b52220ecfc | 49769143324 success |
| #10 | 7cbbf06c6bfefd5a7ba23461e48324671612bfb2 | 0424c6e19955eca0228eb6326bc4ea538759ca6d | 49777257023 success |
| #11 | de290296eee5befaaebc5a288ef469f46144309d | 7cbbf06c6bfefd5a7ba23461e48324671612bfb2 | 49799322033 success |
| #12 | f7479c4156a342942c40d0d7e0081198722a98b8 | de290296eee5befaaebc5a288ef469f46144309d | 49851719228 success |
| #13 | Phase 10.3 current head (reinspect) | f7479c4156a342942c40d0d7e0081198722a98b8 | pending |

Sequence #4→#13, one explicitly authorized merge commit at a time. Verify base/head, current checks/reviews and no unresolved release-blocking findings; verify fresh CI on actual main merge SHA, then separately retarget next to main and review diff/checks. Stop on conflict, unexpected head, failed CI, missing review or authorization. No squash/rebase/force push/deletion. Rename separately only after clearance: inventory remotes, links, webhooks, integrations and Actions; use in-place rename, verify stable ID, redirects, fresh CI, historical links. No integration or rename performed.
