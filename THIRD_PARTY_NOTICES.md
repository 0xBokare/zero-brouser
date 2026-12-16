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
