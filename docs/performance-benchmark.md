# Native synthetic performance benchmark

Reproduce on Linux after `npm ci`: `npm run benchmark` in a normal X11 session or under focused Xvfb/Openbox. The script creates a temporary profile, runs once fresh and once reused, removes the profile, writes test-diagnostics/performance.json, and prints structured PHASE7_BENCHMARK in CI. No real user data, external URLs, screenshots of private content, or disabled sandbox flags. Workload: 450 buttons, 100 table rows, 500-element scan limit, 3 paired reloads, 3 workflow and extension runs per process, 10 repeated local navigations, additional-tab/close and graceful shutdown. Child deadlines and exit validation are mandatory.

Fresh vs reused profile is not a cold OS disk-cache measurement. Working-set sums can double-count shared pages; CPU is a process sample, not system-wide utilization. Synthetic loopback workload is not internet browsing or a long-duration soak. Two startup/shutdown samples, six per most operations, 20 repeated navigation samples across both runs. Median/min/max are recorded; no performance threshold or physical low-end-device claim.

## Baseline measured evidence (before scan batching)
Push [49720982206](https://github.com/0xBokare/zero-brouser/actions/runs/49720982206), revision 8bc62c9; Ubuntu 24.04 runner, Linux 7.0.0-1020-azure, x64, Intel Xeon Platinum 8370C, 4 logical CPUs, 15983 MiB RAM, Electron 45.7.0 / Chromium 156.0.8078.129.
- Fresh/reused launch: 500/490 ms; shutdown 37/33 ms.
- One-tab idle aggregate working set: 708928/699236 KiB; browser process 186456/181872 KiB; sampled idle CPU 0/0%. Two tabs 888156/879688 KiB, after close 785828/775060 KiB, after 10 local navigations 898072/881120 KiB. Process count 5→6→5; RSS not immediately back to idle (allocator/cache retention possible; this is not proof of leak).
- Scan median 405.935 ms (396.83–416.64); extract 6.94 ms (5.94–8.54); workflow extraction 7.81 ms (6.66–18.46); extension extraction 113.395 ms (112.28–115.6); new-tab command 7.445 ms; close-tab command 6.5 ms; repeated navigation 21.105 ms (18.03–24.84).
- Baseline reload values measured dispatch rather than completion and must not be used to infer capture overhead. Follow-up benchmark waits for actual did-finish-load.

The most expensive measured operation is scanning. Source inspection identified three sequential CDP round trips per candidate (inspection, node identity, AX metadata). d4ed05a batches at most four independent read-only candidates, preserves discovery order, drains all in-flight requests before releasing the object group, and does not remove per-request context/signal guards. Test coverage verifies bounded concurrency and failure drainage. Retained after native and measured verification. Extension extraction includes deliberate workflow pacing; do not remove timing/authorization checks for speed. Repeated library reads and longer-term memory retention require separate profiling; no speculative caching of security state.

Low-end 2-core/8-GB physical-device measurements, long-duration browsing, Windows/macOS, external site variability, sustained CPU, and resource leak investigation remain release engineering/field-validation work.

## Final optimized evidence
Final application revision d4ed05ad199e8f62fca5c45a041ba0b60a7db770 passed paired [push CI 49721385396](https://github.com/0xBokare/zero-brouser/actions/runs/49721385396) and [PR CI 49721390868](https://github.com/0xBokare/zero-brouser/actions/runs/49721390868): 121/121 unit tests, zero failures, all native dataset/export/UI/profile/privacy/HTTPS/onboarding gates, benchmark, production build, sandboxed launches and AppImage. [AppImage](https://github.com/0xBokare/zero-brouser/actions/runs/49721390868/artifacts/16963843405) · [Diagnostics](https://github.com/0xBokare/zero-brouser/actions/runs/49721390868/artifacts/16963738366).

Same CPU model comparison: pre-optimization push 49721102017 (ddc500a), post-optimization push 49721385396 (d4ed05a), Intel Xeon 6975P-C, 4 logical CPUs, 15702 MiB RAM, Linux 7.0.0-1018-aws, Electron 45.7.0, Chromium 156.0.8078.129. Separate CI runners; not controlled paired physical-device experiment.

| Metric | Before | After |
|---|---:|---:|
| Scan median ms | 290.51 | 131.73 |
| Extract median ms | 5.08 | 3.85 |
| Workflow extraction median ms | 5.05 | 5.545 |
| Extension extraction median ms | 109.425 | 109.26 |
| Reload without capture median ms | 13.43 | 11.095 |
| Reload with capture median ms | 13.72 | 12.935 |
| Repeated navigation median ms | 15.29 | 14.27 |
| Fresh/reused profile startup ms | 402/407 | 408/393 |
| Shutdown ms | 29/28 | 35/31 |

Scan latency fell 54.7% in this comparison (optimized min 119.15, max 140.92 ms, six samples). PR runner AMD EPYC 9V74 separately recorded 219.755 ms median. Do not generalize across hardware. Post-optimization idle aggregate working set 696160/702768 KiB; two tabs 872448/882468; after close 772868/778588; after browsing 885720/898008. Process counts 5→6→5; idle sampled CPU 0%. Other measurements vary; no universal speedup or leak-free claim.
