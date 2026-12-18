# Installation

Use [system requirements](system-requirements.md) first. No public GitHub release or npm installation is available.

## Internal package

For a new Bowl candidate use the exact inventory from [PR #19](https://github.com/0xBokare/zero-brouser/pull/19) and substitute `Bowl-0.0.1-linux-x64.AppImage` below. The following older candidate retains its original filename and checksum. Never mix inventories.

Download the complete ZIP from [current candidate](../release/current-candidate.md). Sign in if required; artifacts are temporary. Extract into a new directory. Compare the expected SHA-256 on the candidate page with the local AppImage and verify the provided manifest.

```sh
sha256sum -c SHA256SUMS
sha256sum 0xOwl-0.0.1-linux-x64.AppImage
chmod +x 0xOwl-0.0.1-linux-x64.AppImage
profile=$(mktemp -d "$HOME/.owl-test.XXXXXX")
chmod 700 "$profile"
./0xOwl-0.0.1-linux-x64.AppImage --user-data-dir="$profile"
```

Quit other instances first and confirm the disposable directory is actually used. Do not enter sensitive accounts. Candidate is unsigned and not attested; checksum proves matching bytes, not independent safety.

## Source development

```sh
git clone https://github.com/0xBokare/zero-brouser.git
cd zero-brouser
git checkout --detach ec11e0032200b9feca6293342a60f2b48f4881ff
npm ci
npm start
```

Use a separate branch for changes; see [development setup](../developer-guide/development-setup.md).

## FUSE and rollback

If native FUSE fails, inspect `/dev/fuse`, distro libraries and exact error. In a new directory, only after verifying the artifact, run `./0xOwl-0.0.1-linux-x64.AppImage --appimage-extract` then `./squashfs-root/AppRun --user-data-dir="$profile"`. Extracted sandboxed launch is CI-qualified, not physical FUSE acceptance. Stop on sandbox failure; never disable sandboxing. Close the app before backing up its confirmed actual profile path. Use a separate backup copy for migration and rollback; never overwrite the original. [Full procedure](../physical-acceptance-phase-10.3.md) · [Artifact verification](../artifact-verification.md) · [Linux sandbox](../linux-sandbox.md).

## Uninstall without data loss
Close the app. Remove only the downloaded AppImage/extracted application and any desktop launcher you created. Keep profile files and backups unless you explicitly choose to delete them after reviewing the path. Do not delete a shared configuration directory or use sudo to launch.
