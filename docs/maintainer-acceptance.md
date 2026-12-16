# Maintainer acceptance — not yet signed off

CI evidence: ordinary push and PR checks, native synthetic browser tests, HTTPS fixtures, scope/approval and profile regression, benchmark, packaging and extracted sandboxed launch are automated. See release-readiness.md for exact revision and run status. CI does not replace real device acceptance.

On an ordinary Linux x64 account, using a disposable profile and only non-sensitive sites:

- [ ] Download candidate, verify source/run/version, SHA256SUMS and unsigned status.
- [ ] Test normal FUSE launch and extracted launch with sandbox enabled; note distro, kernel and libraries.
- [ ] Create, switch, close tabs; navigate several ordinary websites; verify Back, Forward, Reload, zoom and address bar.
- [ ] Use keyboard and screen reader across all workspaces, 1024×768, 1280×720, 1366×768 and 1920×1080; inspect focus, labels, contrast, scaling, dialogs and scrollability.
- [ ] Run Help demo, terminal scan, element review, extract/filter/sort, CSV and JSON exports (cancel and overwrite).
- [ ] Save/prepare/run a declarative workflow and all six reviewed bundled extensions; verify script drafts never execute.
- [ ] Start/stop capture and passive security observations; inspect sanitized exports.
- [ ] Open/close private tab, confirm persistent data is unaffected; independently clear history/bookmarks/cache.
- [ ] Restart, verify settings/library/workflow/script/extension persistence and explicit migration review; use backups.
- [ ] Run benchmark and longer stability workload; record CPU/RAM/storage/OS, latencies, memory and any failures. No physical-device result is claimed until performed.
- [ ] Record crashes, rendering issues, accessibility barriers and security concerns. Sanitized synthetic evidence only.
- [ ] Review remaining advisories, SBOM coverage, provenance/signing and independent security review.
- [ ] Explicitly accept integration and any public release separately.

## Stacked integration order

As inspected on 2026-12-16, each PR is open, draft and reported mergeable. No merge performed.

| PR | Head | Base | Last PR CI at inspection |
|---|---|---|---|
| [#4](https://github.com/0xBokare/zero-brouser/pull/4) | 03759a409a6aac01245b051df653ee2f269c96f8 | main | [49554810395](https://github.com/0xBokare/zero-brouser/actions/runs/49554810395) passed |
| [#5](https://github.com/0xBokare/zero-brouser/pull/5) | 250e6201238b5885076e329f553913d46103308a | phase-4/script-engine-workflows | [49594893612](https://github.com/0xBokare/zero-brouser/actions/runs/49594893612) passed |
| [#6](https://github.com/0xBokare/zero-brouser/pull/6) | 67fd0703b16f75d247bb8848c72b2b3859a66633 | phase-5/network-security-workspace | [49597615737](https://github.com/0xBokare/zero-brouser/actions/runs/49597615737) passed |
| [#7](https://github.com/0xBokare/zero-brouser/pull/7) | See latest PR head | phase-6/extension-sdk | See release-readiness.md |

Maintainer reviews #4 then merges with history-preserving strategy if accepted, retargets #5 to main and reruns fresh CI; repeat #6 then #7. If merge commits or conflict resolution change content, inspect the actual diff and rerun mandatory gates on each resulting revision. Do not squash/rebase without reconciling the stacked dependencies, do not force-push protected branches, and do not merge based on stale CI. No authorization to merge or release is implied.
