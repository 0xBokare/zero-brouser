# Installation — current internal branch

Use an ordinary non-root Linux x64 graphical session, Node 22.13+ and npm. Check out phase-7/alpha-release-hardening, run npm ci then npm start. Ubuntu 24.04 CI verifies development/native integration, unpacked sandboxed startup and extracted AppImage launch. No native FUSE or physical Debian/Kali compatibility claim. Follow [sandbox guidance](linux-sandbox.md) and [artifact verification](artifact-verification.md). Current version 0.0.1; proposed alpha remains gated. Never run with sandbox disabled.

Build with npm run build; package with npm run package:linux (requires authenticated system squashfs-tools). CI attaches internal artifacts only when checks pass. Obtain the exact successful run listed in [release readiness](release-readiness.md), verify SHA256SUMS, then launch the verified file if the distribution supports Chromium sandboxing. No public signed release exists.

For testing use Help → Open local demo. For native tests and benchmarking see testing.md and performance-benchmark.md. Before version transitions see upgrade-downgrade.md.

## Current Phase 10 internal development
Use branch phase-10/stabilization-integration for this candidate, not the historical Phase 7 example above. Verify retrieved checksum and exact revision; see physical-testing.md. Normal non-root FUSE launch must be physically tested. For removal, close all instances and delete only the AppImage or its extracted directory and any desktop shortcut you installed. Preserve profile data by default; backup and verify offline before any deliberate profile removal. Do not delete legacy profile identifiers to uninstall the application. No published package or alpha yet.
