# Third-party notices — inventory preparation

0xOwl project code: MIT, see LICENSE. This is a preliminary index, not a complete legal notice bundle. Preserve all upstream license texts and notices; the project license does not relicense dependencies.

- Electron 45.7.0: [upstream license](https://github.com/electron/electron/blob/main/LICENSE), MIT; distributed archive includes upstream notices that must remain intact.
- Chromium: [upstream license](https://chromium.googlesource.com/chromium/src/+/main/LICENSE), multiple additional third-party licenses. Preserve the actual packaged Chromium notices; inspect exact version.
- Embedded Node.js: [upstream license and notices](https://github.com/nodejs/node/blob/main/LICENSE), including bundled dependencies.
- AppImage type2-runtime: [upstream project](https://github.com/AppImage/type2-runtime), exact tag 20251108; inspect actual runtime distribution license and bundled dependencies; do not assert license based on name.
- Runtime JS and renderer: derive exact versions from package-lock.json, runtime-inventory.json, actual renderer modules and npm SPDX. The full installed npm graph includes build-only packages, not all distributed.
- Native libraries, ASAR resources, fonts, icons, demos and documentation assets: exact files, version/supplier/attribution and redistribution obligations still require review.

No legal approval. Retain editable original artwork and deterministic icon generation. Before distribution, reconcile actual extracted candidate with SPDX and upstream notices and include all required notices in distributed package.

## Pinned AppImage runtime source evidence (2026-12-16)

The verbatim notice at [tag 20251108](https://github.com/AppImage/type2-runtime/blob/20251108/LICENSE) is preserved in licenses/AppImage-type2-runtime-20251108.txt and included in AppImage payload as LICENSE.AppImage-runtime. The notice identifies musl, libfuse, squashfuse, zstd and zlib. The same tag's [Makefile](https://github.com/AppImage/type2-runtime/blob/20251108/src/runtime/Makefile) additionally links mimalloc; the [Dockerfile](https://github.com/AppImage/type2-runtime/blob/20251108/scripts/docker/Dockerfile) uses Alpine 3.21 and unversioned package installation. [Dependency script](https://github.com/AppImage/type2-runtime/blob/20251108/scripts/common/install-dependencies.sh) pins libfuse 3.15.0 (source SHA-256 70589cfd5e1cff7ccd6ac91c86c01be340b227285c5e200baa284e401eea2ca0), applies its mount.c patch, and pins squashfuse 0.5.2 (source SHA-256 db0238c5981dabbd80ee09ae15387f390091668ca060a7bc38047912491443d3). These are source-declared build inputs, not independent binary component identity proof. Exact Alpine package revisions and mimalloc inclusion/license notice need reconciliation against the actual release build log and source. Assess static libfuse redistribution/source/relink obligations with qualified counsel; the upstream link list is not itself clearance. No public distribution authorized.

## Embedded Node notice reconciliation

The exact [Node v24.23.0 upstream LICENSE](https://github.com/nodejs/node/blob/v24.23.0/LICENSE) is preserved at licenses/Node-v24.23.0.txt (Git blob e2bdb733465f6e8e86e81daea3142aea0dd682bd, 157604 bytes). The copied blob was verified identical through GitHub. The Linux packaging script now checks the actual installed Electron embedded Node version and exact upstream notice blob, copies it as LICENSE.Node, and checks its preservation in the extracted AppImage. This is additional source-level notice coverage, not a complete Electron-specific dependency or legal reconciliation. New package/retrieval CI pending.

## Phase 10.3 — source-pinned notice coverage

Electron 45.8.0 / Chromium 156.0.8078.149 / embedded Node 24.24.0 replace the historical 45.7.0 checkpoint. [Node 24.24.0 LICENSE](https://github.com/nodejs/node/blob/v24.24.0/LICENSE) has identical Git blob e2bdb733465f6e8e86e81daea3142aea0dd682bd to 24.23.0; retained separately and packaged as LICENSE.Node with runtime check. Official Electron ZIP SHA256 3cd5f5ac6fceb1a79f4ec6c581ae533f254303836680a9a4144a1fafe889a9e3 from upstream SHASUMS256.txt; exact qualification pending. The AppImage runtime source build script declares libfuse 3.15.0 and squashfuse 0.5.2. Their verbatim source-tag [LGPL2.txt](https://github.com/libfuse/libfuse/blob/fuse-3.15.0/LGPL2.txt), [LICENSE](https://github.com/libfuse/libfuse/blob/fuse-3.15.0/LICENSE) and [squashfuse LICENSE](https://github.com/vasi/squashfuse/blob/0.5.2/LICENSE) are preserved and copied to AppImage only. Source-tag blobs: 4362b49151d7b34ef83b3067a8f9c9f877d72a0e, 184a5b27c6cfec5ff4c70ab186ab94c82dae1de3, 2c821bbaa662c7e863424b0523f032b77ab75d87. These notices improve coverage, not proof of actual linked component identities or complete static-link redistribution compliance. Exact musl, zstd, zlib, mimalloc versions and corresponding source/notice/relink obligations still require upstream build evidence and qualified legal review. Renderer packages and asset attribution still need complete reconciliation. No legal clearance or public distribution authorization.

## Runtime source recipe follow-up (2026-12-17)

Upstream 20251108 resolves to dd6cebedcbddde9c82f89b011e8e1d40b6e43868. Its static link recipe and declared source archive SHA-256 values for libfuse 3.15.0 and squashfuse 0.5.2 are documented in docs/native-component-inventory.md. The libfuse mount.c modification must be included in corresponding-source reconciliation. Alpine 3.21 Docker recipe installs unversioned musl/zstd/zlib/mimalloc packages; exact linked identities remain unverified. This is source evidence, not completed source delivery or legal clearance.

## Phase 10.5 delivered archive
Independent extraction on [49973124403](https://github.com/0xBokare/zero-brouser/actions/runs/49973124403) identifies 914 ASAR members, Zod 4.6.7 MIT with actual LICENSE, and 0xOwl 0.0.1 MIT. Electron 45.8.0, Chromium 156.0.8078.149, Node 24.24.0. Nine top-level notices preserved. See docs/native-component-inventory.md for unresolved static component identity and licensing/source/relink obligations. Not legal clearance.

## Phase 12 editor and PTY

CodeMirror 6 and its Lezer/editor dependency closure are pinned by the npm-generated lock (initial audit: zero reported vulnerabilities). Packaging collects the actual installed MIT license texts and versions into LICENSE.CodeMirror and verifies preservation in the extracted AppImage. The Linux PTY helper is application-owned MIT source and uses the installed system CPython 3; Python is not bundled and its runtime remains a host dependency. No node-pty binary is distributed. Complete native licensing/legal review remains separate.
