# Phase 11 acceptance checkpoint

**Overall: engineering continuation, release blocked.** Product 0xOwl 0.0.1, Linux x64, draft [PR #16](https://github.com/0xBokare/zero-brouser/pull/16), base Phase 10.5. The preceding verified code+documentation checkpoint `7a9cfd01016de18ebf228ae0a666a645ea3df718` has successful [push CI](https://github.com/0xBokare/zero-brouser/actions/runs/50017491630), [PR CI](https://github.com/0xBokare/zero-brouser/actions/runs/50017500828) and [docs validation](https://github.com/0xBokare/zero-brouser/actions/runs/50017491567). Code baseline `bc71c73` passed 197/197 tests, native desktop, packaging and [bounded stability](https://github.com/0xBokare/zero-brouser/actions/runs/50015921862). Screenshot gallery contains 22 verified images. The subsequent code/test revision `e141baa743132aac9dbc3b6450f7fa40734a910b` passed typecheck, unit tests and both push/PR native layout and editing stages, plus the full extended browser workflow. Full push/PR packaging and compatibility qualification were still running at this observation. The bounded stability run at implementation revision `08e1a66` passed; later test/documentation changes are separately tracked.

| Gate | Status | Evidence / next action |
|---|---|---|
| Graphite UI, docking, groups, center, native float/detach, terminal continuity | Passed at prior checkpoint | Exact green CI above; new hardening requires fresh verification |
| Native focus and scope hardening | Native regression passed | [Push](https://github.com/0xBokare/zero-brouser/actions/runs/50023885019), [PR](https://github.com/0xBokare/zero-brouser/actions/runs/50023896621) |
| Extended accessibility and permission scope | Passed (sampled) | [Extended CI](https://github.com/0xBokare/zero-brouser/actions/runs/50023884679); not independent assessment |
| README, native screenshots and docs | Passed at prior checkpoint | [Gallery](assets/screenshots/README.md) |
| Physical Linux basic AppImage use | Partial | Maintainer report 2026-12-17, exact tested SHA/hash and task details not supplied |
| Full physical acceptance incl. Wayland, scaling, multiple monitors and printer | Not tested individually | [Physical checklist](maintainer/physical-testing.md) |
| Independent security/accessibility review | Blocked | [Review handoff](independent-security-review.md), separate reviewers needed |
| Native runtime advisories, licensing and name clearance | Partial / blocked | [Prior release matrix](release/final-acceptance.md); legal and upstream evidence required |
| Camera, microphone, geolocation positive access | Explicitly deferred | First-alpha maintainer approval; keep denied in production |
| Stacked merge, rename, signing, publication | Not authorized | [Integration plan](maintainer/integration-plan.md); separately explicit authorization required |

## Scope and limitations

Four additional groups are supported; primary Elements/DOM and terminal remain distinct. Normal-tab terminal transfers are bounded, memory-only, document scoped, not complete renderer serialization. Physical smoke testing does not establish the remaining acceptance gates. No version bump, public release, repository rename or merge is implied.

See [testing](testing.md), [workspace layout](workspace-layout.md), [IPC inventory](privileged-ipc-inventory.md) and [release gates](release/final-acceptance.md).

## New engineering evidence

[Extended run 50023884679](https://github.com/0xBokare/zero-brouser/actions/runs/50023884679) completed successfully: sampled native layouts at four window sizes, group AX names and relationships, keyboard Home/End/arrow focus, overlay move/resize, visible 2px focus, reduced motion, native PDF/print and production device denial across ten normal/private contexts. The production permissions remain denied. [Two-CPU bounded stability 50023779862](https://github.com/0xBokare/zero-brouser/actions/runs/50023779862) passed at `08e1a66c923fde740d9e642b7d0813a2f5bef91a`. These are hosted engineering results, not physical-device or independent review evidence.
