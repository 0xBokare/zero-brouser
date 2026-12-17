# Phase 13 acceptance record

Base: 12175a6a1adfd96a43c88cde6263c1a793ac1533, Phase 12.2 push 50057918934 / PR 50057927251 / native 50057918836 all passed. Draft stacked [PR #18](https://github.com/0xBokare/zero-brouser/pull/18). No SDK repository changes.

Verified Phase 13 checkpoint 3aae7a4398172ceb04a34605bc48389abb100a3f: [native run 50071359080](https://github.com/0xBokare/zero-brouser/actions/runs/50071359080), 5/5 protocol tests, 8/8 actual Electron stages, Python and Node through actual native PTY; [Phase 12 regression 50071358697](https://github.com/0xBokare/zero-brouser/actions/runs/50071358697) passed. Native evidence artifact 17123354190. Two CPU affinity, 15984 MiB runner RAM (not physical 8GB cap). 8 metadata reads 13.3203 ms; multi-client p50 0.374101 ms / p95 1.249493 ms (8 samples), main CPU 3725 us; Electron working sets 536396 KiB disabled, 717716 enabled, 732296 one client, 808740 multiple, 827928 after cleanup (not isolated overhead or leak proof). Native denied/cancelled/disconnected writes checked against unchanged fixture submission count.

Earlier general full CI 1d653afca50d6ed07c2f2b0796641e0cfbd53205 run 50069662219 passed, including retrieved artifact verification; later 9ef3613e008d1c9b54ceef7c5ab176b779cbc4a9 run 50070578009 passed. Neither is a packaged protocol acceptance result. At 3aae7a4 full push 50071358738 and PR 50071369969 failed virtual printer preflight; historical Phase 8 additionally lacked renderer build after preflight failure. Do not treat failed or skipped jobs as passed. Subsequent correction separates package test dependencies from printer setup and adds independent packaged protocol job. Final exact-head status must be checked in Actions, not inferred from previous checkpoints.

| Criterion | Status at verified native checkpoint |
|---|---|
| Real local protocol / opt-in / pairing / scoped capability | PASS |
| Python and Node actual browser and PTY | PASS |
| Metadata/discovery/reviewed fill/click/visible wait/extraction | PASS |
| Same-origin navigation and scope invalidation | PASS |
| Full proposed method and event matrix | PARTIAL |
| Cancellation / revocation / expiry / duplicate IDs / malformed frames | PASS (covered cases) |
| Negative security matrix and actual side-effect checks | PARTIAL; further crash and abuse testing needed |
| Private/remote guest isolation | PASS (covered cases) |
| Packaged protocol qualification | NOT TESTED at this checkpoint |
| Performance / prolonged protocol stability | PARTIAL |
| Phase 12 native regression | PASS |
| Final exact-head push/PR all jobs | PARTIAL |
| SDK conformance and publication | DEFERRED Phase 14 |
| Physical Kali / independent security and accessibility / release | BLOCKED pending separate verification and authorization |

## Phase 13 final baseline (verified before Phase 13.1)

Revision 6ab47ba6875732191fcb67047d3b790b78933fa3: full push [50073276682](https://github.com/0xBokare/zero-brouser/actions/runs/50073276682), full PR [50073293154](https://github.com/0xBokare/zero-brouser/actions/runs/50073293154), native/packaged push 50073276835 and PR 50073293471 all passed. 221/223 automated tests (two skips), zero reported npm audit vulnerabilities. Retrieved push AppImage SHA-256 181a76434f632af9d07f5cfe607ee76fe569d3917cf9d91d64bf5e7d0d65f99a; independent PR build 773cad9be67ba4b45754bbd12bf942840bcfa22168a90448cfb488333f93d216. Dedicated packaged candidate was a separate build. Earlier pending records are historical. Physical and independent gates remain open.

## Phase 13.1 qualified native checkpoint

Revision f459184dddf645804b7e1eb2d41291fb882e1419: [50078425144](https://github.com/0xBokare/zero-brouser/actions/runs/50078425144), native job 154392261248. 13/13 protocol tests, one Python conformance unittest (five malformed-peer cases), 12/12 actual Electron stages, all 42 registered method success paths across stages including actual PTY clients and local processed table results. Real reviewed control state checks, hidden names and hidden/oversize extraction, duplicate names, stale/removed/replaced elements, replacement during review, cancellation/disconnect without form side effects, multiple-client locks, same-document invalidation, same-origin navigation/reload, blocked cross-origin redirect, active-tab switch, close, renderer crash/destruction/recovery, private and cross-origin frame exclusion, live-client server disable and browser shutdown. [Native evidence](https://github.com/0xBokare/zero-brouser/actions/runs/50078425144/artifacts/17126354445). Schema digest edd26a5d6e588577fc94b155cc1d271633fc2cd6d9fbbf7c867987e4ae5c0eb7 for that revision; use generated manifest for subsequent revisions. Earlier lifecycle runs failed because shared fixture URL selection could target a different guest; unique URLs and the actual recovery challenge command corrected the harness. Do not count those failed runs as passes.

Native five-cycle workload: 70 browser read/discover/extract requests, 60 metadata latency samples, p50 0.948359ms / p95 3.953828ms, max observed queued bytes 0, 2 CPU affinity / 15984 MiB host RAM. Process-tree sum RSS 1427484→1453352 KiB, 13 processes; cumulative CPU seconds 5→6 (coarse snapshots), not isolated service overhead or proof of leak-free behavior. Actual slow-reader pressure and connection saturation tested separately. No 8GB memory cap or physical Kali qualification. [Method matrix](../protocol/method-matrix.md), [event registry](../protocol/event-registry.md), [SDK handoff](sdk-handoff-phase14.md).

Phase 13.1 remains experimental. The exact final head's full CI, independent retrieved candidate, dedicated native/package and Phase 12 regression must be evaluated from Actions; a successful earlier checkpoint is not a final revision claim. Remaining limitations: no individually observed page.loaded delivery; no comprehensive after-native-dispatch/response-race, abrupt browser kill or prolonged leak qualification; no SO_PEERCRED API; Python reference client synchronous and lightweight validation; same-UID compromise out of scope. Physical and independent review/release gates remain separate.
