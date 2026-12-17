# History-preserving integration plan

Repository ID 1497464971; default main at d3eb3e1f800af2bd4ff5fd19fbb6e911657cda9e. Public repository zero-brouser. At pre-closure inventory all eleven PRs below were open drafts, mergeable, zero reviews. Latest PR CI passed at the listed head; direct branch-protection endpoint returned 403, visible protected flag false and ruleset listing empty are not proof of absent approval requirements. Merge commits enabled. No action authorized.

| PR | Exact head | Base | Observed passing PR CI |
|---|---|---|---|
| [#4](https://github.com/0xBokare/zero-brouser/pull/4) | `03759a409a6aac01245b051df653ee2f269c96f8` | main | [49554810395](https://github.com/0xBokare/zero-brouser/actions/runs/49554810395) |
| [#5](https://github.com/0xBokare/zero-brouser/pull/5) | `250e6201238b5885076e329f553913d46103308a` | phase-4/script-engine-workflows | [49594893612](https://github.com/0xBokare/zero-brouser/actions/runs/49594893612) |
| [#6](https://github.com/0xBokare/zero-brouser/pull/6) | `67fd0703b16f75d247bb8848c72b2b3859a66633` | phase-5/network-security-workspace | [49597615737](https://github.com/0xBokare/zero-brouser/actions/runs/49597615737) |
| [#7](https://github.com/0xBokare/zero-brouser/pull/7) | `cbd08edc47a641d4db1bc97ac1e1d489817947ac` | phase-6/extension-sdk | [49727045563](https://github.com/0xBokare/zero-brouser/actions/runs/49727045563) |
| [#8](https://github.com/0xBokare/zero-brouser/pull/8) | `fa3a8c674cc3d5ca7c31ddd07b7d50b52220ecfc` | phase-7/alpha-release-hardening | [49747138323](https://github.com/0xBokare/zero-brouser/actions/runs/49747138323) |
| [#9](https://github.com/0xBokare/zero-brouser/pull/9) | `0424c6e19955eca0228eb6326bc4ea538759ca6d` | phase-8/native-browser-experience | [49769143324](https://github.com/0xBokare/zero-brouser/actions/runs/49769143324) |
| [#10](https://github.com/0xBokare/zero-brouser/pull/10) | `7cbbf06c6bfefd5a7ba23461e48324671612bfb2` | phase-9/0xbrowser-rebranding | [49777257023](https://github.com/0xBokare/zero-brouser/actions/runs/49777257023) |
| [#11](https://github.com/0xBokare/zero-brouser/pull/11) | `de290296eee5befaaebc5a288ef469f46144309d` | phase-10/stabilization-integration | [49799322033](https://github.com/0xBokare/zero-brouser/actions/runs/49799322033) |
| [#12](https://github.com/0xBokare/zero-brouser/pull/12) | `f7479c4156a342942c40d0d7e0081198722a98b8` | phase-10.1/essential-browser-features | [49851719228](https://github.com/0xBokare/zero-brouser/actions/runs/49851719228) |
| [#13](https://github.com/0xBokare/zero-brouser/pull/13) | `f68ac8bc91ccbbd38c760f28abd06f7789fcc7c9` | phase-10.2/final-acceptance-integration | [49966132992](https://github.com/0xBokare/zero-brouser/actions/runs/49966132992) |
| [#14](https://github.com/0xBokare/zero-brouser/pull/14) | `34a0ce7a412627636247609b6572f607ec556a9d` | phase-10.3/release-freeze-integration | [49970259159](https://github.com/0xBokare/zero-brouser/actions/runs/49970259159) |

Closure is stacked on #14 and must follow it. Re-read every live head/base, approvals, conflicts, rules and release blockers before any action. Obtain explicit approval for each merge and retarget. Merge in order #4 through #14 then closure using normal merge commits; after each merge verify main exact new commit and CI, then authorize the next retarget and re-review its actual diff. Stop on mismatch/failure. No force push, branch deletion, squash history or auto-merge. Rename separately only after legal clearance and explicit approval; verify repository ID, links, remotes, workflows and artifact access, update README and metadata only when authorized. Signing/attestation/tag/version/publication are independent approvals. Historical [integration record](../integration-plan.md).

## Phase 11 integration boundary — 2026-12-17

Live inspection: PRs #4–16 are open and draft, with each based on the preceding branch (PR #4 based on main). #15 head `214981e3753c98e0c8031b8117390eabebcab821`; #16 last fully green checkpoint `7a9cfd01016de18ebf228ae0a666a645ea3df718`; new hardening and acceptance documentation require current-head checks. The maintainer's basic AppImage smoke test is partial physical acceptance only. No new explicit merge, retarget, rename, signing, publication or version-change authorization. Preserve the stack and stop before integration until separately authorized and required reviews are complete.
