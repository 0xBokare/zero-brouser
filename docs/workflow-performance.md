# Reproducing the measurements

Run `node --test tests/studio.test.cjs` on Node 22 with type stripping enabled. STUDIO_BENCH records 100 iterations at each size. The 90-node fixture tests rejection. The native desktop suite logs STUDIO_RENDER for JSON input to two animation frames and board scrolling. These samples include scheduling time. They are not continuous pointer latency measurements.

The pinned SDK memory job measures repeated Studio mounts, five insertions, undo and redo, zoom, browser validation and closure alongside the earlier workload. Check both memory artifacts and compare lifecycle counts, duration, idle RSS and resource deltas. The additional work changes throughput. Keep hosted measurements separate from physical hardware observations.
