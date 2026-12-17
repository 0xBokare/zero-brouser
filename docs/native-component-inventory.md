# Native component inventory — Phase 10.2

The existing SPDX 2.3 npm graph includes Electron/Chromium/embedded Node top-level records and the renderer bundle module inventory. New scripts/native-inventory.cjs inventories actual AppImage content using the pinned runtime prefix SHA-256 and squashfs extraction. It records relative path, file class, byte count, SHA-256 and symlink targets without following them; archive is hashed as one container. Release-inventory generation binds the resulting nativeFiles record to the AppImage digest in runtime-inventory.json (itself checksum protected). No fabricated native component identities/relationships or license declarations.

Known pinned inputs: Electron 45.7.0 official ZIP SHA256 12d485d751fd7b301898d7186704f8826e639d9d246be12edc7f3bb0090e768d; AppImage type2-runtime tag 20251108 SHA256 2fca8b443c92510f1483a883f60061ad09b46b978b2631c807cd873a47ec260d. Candidate runtime must report actual embedded Chromium/Node versions. Remaining: identify native .so and linked component suppliers/versions/licenses from upstream sources and actual binaries; map ASAR contents/renderer assets to notices; enumerate Chromium bundled third-party components and source obligations. Do not infer native library version from filename. Validate SPDX and independently retrieve candidate in CI. New native scan/packaging not yet qualified. Existing prior artifact remains separately attributable.

## 2026-12-16 continuation

Packaging now copies project MIT and third-party notice index alongside preserved upstream Electron/Chromium notices. Native inventory adds SHA-1/SHA-256, readelf machine/SONAME/NEEDED/build ID without executing libraries, payload SPDX entries and verification code, and a retrieved-AppImage re-extraction/check path after pinned prefix validation. Exact latest CI is pending; no claim of complete native license identity or legal clearance. Last fully retrieved artifact at f6e49d2adc4161c275dce638c8c4fd2f68256639 predates these expanded checks.

## Targeted artifact verification

At exact revision 4eb7e45c7651e239aa3e520b53b6cfafa654788c, targeted run [49818366411](https://github.com/0xBokare/zero-brouser/actions/runs/49818366411) completed both inventory and separate retrieval jobs. Actual artifact 127597048 bytes; SHA-256 04edefbd710a85a83a20deb6ec7f809f21245c8b6c7f827d6406f39e397c8c6b. Both scans observed 85 regular files and six ELF files; verified SPDX payload checksums and schema. Notices: LICENSE, LICENSE.0xOwl, LICENSES.chromium.html and THIRD_PARTY_NOTICES.md. This targeted candidate predates the added pinned runtime notice and is not the final fully qualified candidate. Source-declared runtime components and the mimalloc notice gap are recorded in THIRD_PARTY_NOTICES.md. Do not infer full licensing compliance.

## Phase 10.3

f7479c4 retrieval verified 87 files, six ELF and six notice files; previous pending notes superseded. New Electron 45.8.0 and Node 24.24.0 source-pinned notice plus libfuse/squashfuse source tag notices require new package/retrieval. See THIRD_PARTY_NOTICES.md. Exact runtime static dependencies (musl/zstd/zlib/mimalloc), actual bundled component/license mapping and source/relink obligations remain unresolved.

## Exact upstream runtime source recipe — 2026-12-17

Reviewed AppImage/type2-runtime tag 20251108, resolved commit dd6cebedcbddde9c82f89b011e8e1d40b6e43868. The distributed runtime prefix digest remains 2fca8b443c92510f1483a883f60061ad09b46b978b2631c807cd873a47ec260d. Source recipe evidence (not byte-level attribution of every linked object):

| Source item | Evidence at upstream commit |
|---|---|
| Runtime build | [Makefile](https://github.com/AppImage/type2-runtime/blob/dd6cebedcbddde9c82f89b011e8e1d40b6e43868/src/runtime/Makefile), blob 9fd4165eff6c307befedd6a6cb5e0227cee6ff95: static PIE, squashfuse, squashfuse_ll, zstd, zlib, fuse3, mimalloc |
| libfuse 3.15.0 | [Installer](https://github.com/AppImage/type2-runtime/blob/dd6cebedcbddde9c82f89b011e8e1d40b6e43868/scripts/common/install-dependencies.sh), blob 0e21cdb2416482f298a8cb349018ea2afbe02720: archive https://github.com/libfuse/libfuse/releases/download/fuse-3.15.0/fuse-3.15.0.tar.xz, declared SHA256 70589cfd5e1cff7ccd6ac91c86c01be340b227285c5e200baa284e401eea2ca0, static build |
| Local libfuse modification | [mount.c patch](https://github.com/AppImage/type2-runtime/blob/dd6cebedcbddde9c82f89b011e8e1d40b6e43868/patches/libfuse/mount.c.diff), blob e3a698150ac90049277e9bb583249e6f85123383; upstream applies it before static build. The source redistribution package must account for this modification. |
| squashfuse 0.5.2 | Same installer: archive https://github.com/vasi/squashfuse/archive/0.5.2.tar.gz, declared SHA256 db0238c5981dabbd80ee09ae15387f390091668ca060a7bc38047912491443d3 |
| musl, zstd, zlib, mimalloc | [Dockerfile](https://github.com/AppImage/type2-runtime/blob/dd6cebedcbddde9c82f89b011e8e1d40b6e43868/scripts/docker/Dockerfile), blob 07b653395d10ae90a6b682b1b87429b085fd9ecc: Alpine 3.21 and unversioned apk dependencies. Exact historical installed package versions cannot be established from this recipe. |

Upstream archive checksums are recorded from the source script, not claimed as independently downloaded/verified archives. No upstream push workflow run was returned for the tag commit by the available connector; no historical package manifest or debug-symbol inspection obtained. Do not substitute current Alpine package versions for historical binary identities. For public distribution obtain exact upstream corresponding sources including patches, historical APK identities and applicable license texts; assess LGPL static-link/relink requirements with legal reviewer, and confirm the source delivery mechanism before publishing. These limitations remain an alpha blocker.
