# Testing and qualification

Run from a clean checked-out revision with dependencies installed by npm ci. Use a graphical non-root Linux session with a window manager and isolated fixtures. CI uses Xvfb, native GTK/CUPS utilities, xdotool and local HTTPS certificates. Read [.github/workflows/ci.yml](../../.github/workflows/ci.yml) for the exact setup; never disable the sandbox.

| Command | Purpose |
|---|---|
| npm run typecheck | Renderer/shared strict TypeScript |
| npm run lint | Node syntax checks |
| npm test | Node test runner |
| npm run test:desktop | Broad native integration, TLS, approval and profiles |
| npm run test:phase8 | Native layout, tools, keyboard and clipboard |
| npm run test:browser | Downloads/uploads, PDF/media, permissions and printing |
| npm run benchmark | Bounded local synthetic timings |
| npm run stability | Bounded repeated lifecycle workload |
| npm run build | Renderer and unpacked Linux output |
| npm run package:linux | Linux AppImage |
| node scripts/docs-check.cjs | Documentation links, required pages and command inventory |

[Extended workflow](../../.github/workflows/browser-extended.yml) runs isolated synthetic capability/PDF/accessibility and public informational probes; [targeted](../../.github/workflows/phase102-targeted.yml) covers CUPS and retrieved inventory; [stability](../../.github/workflows/stability.yml) records hardware and process counts. Test fake devices/coordinates are isolated probes only. Do not conflate hosted CI with physical Kali, actual camera/geo, physical print or independent reviews. [Current evidence](../release/current-candidate.md).
